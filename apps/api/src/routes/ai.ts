import express, { Router } from 'express';
import { Types } from 'mongoose';
import {
  patientSearchSchema,
  triageSchema,
  type ChartSummary,
  type DoctorDirectoryEntry,
  type OcrPrescription,
  type PatientListItem,
  type PatientSearchResult,
  type TriageResult,
} from '@medistore/shared';
import { User } from '../models/User.js';
import { CareLink } from '../models/CareLink.js';
import { ClinicalRecord } from '../models/ClinicalRecord.js';
import { Prescription } from '../models/Prescription.js';
import { Vital } from '../models/Vital.js';
import { ml } from '../lib/ml.js';
import { parse } from '../lib/validate.js';
import * as serialize from '../lib/serialize.js';
import { audit } from '../services/audit.js';
import { activeLinkFilter, requireChartAccess, requirePermission } from '../services/access.js';

export const aiRouter = Router();

/* ---------- Patient documents: the minimum each feature needs ---------- */

const VITAL_KEYS: Record<string, string> = { heart_rate: 'heart_rate', glucose: 'glucose', weight: 'weight', spo2: 'spo2', temperature: 'temperature' };

function age(dob?: Date | null) {
  if (!dob) return null;
  const now = new Date();
  let a = now.getFullYear() - dob.getFullYear();
  if (now.getMonth() < dob.getMonth() || (now.getMonth() === dob.getMonth() && now.getDate() < dob.getDate())) a -= 1;
  return a;
}

const isoDay = (d: Date) => d.toISOString().slice(0, 10);

/**
 * Build the documents the ML service reads. Search needs structured facts only;
 * a summary also needs the notes. Names are omitted from search payloads: the
 * service matches on ids and the API joins names back on.
 */
async function patientDocs(patientIds: Types.ObjectId[], opts: { notes: boolean; names: boolean }) {
  const [users, rxs, vitals, records] = await Promise.all([
    User.find({ _id: { $in: patientIds }, role: 'patient' }).lean(),
    Prescription.find({ patient: { $in: patientIds }, status: 'active', expiresAt: { $gt: new Date() } }).lean(),
    Vital.find({ patient: { $in: patientIds }, measuredAt: { $gte: new Date(Date.now() - 3 * 365 * 86_400_000) } })
      .sort({ measuredAt: 1 })
      .lean(),
    ClinicalRecord.find({ patient: { $in: patientIds } })
      .sort({ occurredAt: 1 })
      .lean(),
  ]);
  const by = <T extends { patient: Types.ObjectId }>(rows: T[]) => {
    const m = new Map<string, T[]>();
    for (const r of rows) m.set(String(r.patient), [...(m.get(String(r.patient)) ?? []), r]);
    return m;
  };
  const rxBy = by(rxs);
  const vBy = by(vitals);
  const recBy = by(records);

  return users.map((u) => {
    const id = String(u._id);
    const vit: Record<string, { date: string; value: number }[]> = {};
    for (const v of vBy.get(id) ?? []) {
      const day = isoDay(v.measuredAt);
      if (v.type === 'blood_pressure') {
        (vit.systolic ??= []).push({ date: day, value: v.value });
        if (v.value2 != null) (vit.diastolic ??= []).push({ date: day, value: v.value2 });
      } else if (VITAL_KEYS[v.type]) {
        (vit[VITAL_KEYS[v.type]!] ??= []).push({ date: day, value: v.value });
      }
    }
    const recs = recBy.get(id) ?? [];
    return {
      id,
      name: opts.names ? u.name : '',
      age: age(u.patient?.dateOfBirth ?? null),
      sex: u.patient?.sex ?? 'unspecified',
      // Patient-reported conditions plus diagnoses written by clinicians.
      conditions: [
        ...(u.patient?.conditions ?? []).map((name) => ({ name, active: true })),
        ...recs.filter((r) => r.kind === 'diagnosis').map((r) => ({ name: r.title, active: true, onset: isoDay(r.occurredAt) })),
      ],
      medications: (rxBy.get(id) ?? []).flatMap((p) => (p.medication ? [p] : [])).map((p) => ({
        name: p.medication!.name,
        display: `${p.medication!.name} ${p.medication!.strength} ${p.medication!.form}`,
        active: true,
        start: isoDay(p.createdAt),
      })),
      allergies: (u.patient?.allergies ?? []).map((a) => a.substance),
      vitals: vit,
      notes: opts.notes
        ? recs.slice(-8).map((r) => ({
            date: isoDay(r.occurredAt),
            title: r.title,
            text: r.amendments?.length ? r.amendments[r.amendments.length - 1]!.body : r.body,
          }))
        : [],
    };
  });
}

/* ---------- Symptom triage (patients) ---------- */

aiRouter.post('/triage', async (req, res) => {
  await requirePermission(req, 'triage:use');
  const { symptoms } = parse(triageSchema, req.body);
  const out = await ml<Omit<TriageResult, 'doctors'>>('/triage', { text: symptoms });

  const wanted = out.redFlags.length ? [] : [out.recommended, ...out.suggestions.map((s) => s.specialty)];
  const doctors = await User.find({ role: 'doctor', status: 'active', 'staff.specialty': { $in: wanted } }).lean();
  const ordered: DoctorDirectoryEntry[] = wanted.flatMap((sp) =>
    doctors.filter((d) => d.staff?.specialty === sp).map((d) => ({ id: String(d._id), name: d.name, specialty: sp })),
  );
  const unique = [...new Map(ordered.map((d) => [d.id, d])).values()];

  // Record that triage ran and what it suggested. Never the symptom text itself.
  await audit(req, {
    action: 'triage.suggest',
    resourceType: 'triage',
    reason: out.redFlags.length ? `red flag: ${out.redFlags.map((f) => f.id).join(', ')}` : `suggested ${out.recommended}`,
  });
  const body: TriageResult = { ...out, doctors: unique };
  res.json(body);
});

/* ---------- Plain-English search over a doctor's own patients ---------- */

aiRouter.post('/patients/search', async (req, res) => {
  const user = await requirePermission(req, 'patients:search');
  const { query } = parse(patientSearchSchema, req.body);

  // Only patients this doctor is linked to are ever sent to the model.
  const links = await CareLink.find({ doctor: user._id, ...activeLinkFilter() }).select('patient').lean();
  const ids = [...new Set(links.map((l) => String(l.patient)))].map((id) => new Types.ObjectId(id));
  const docs = await patientDocs(ids, { notes: false, names: false });

  const out = await ml<{ interpretation: string[]; unmatched: string[]; matches: { id: string; evidence: string[] }[] }>('/search', {
    query,
    patients: docs,
  });
  const allowed = new Set(ids.map(String));
  const hits = out.matches.filter((m) => allowed.has(m.id));
  const users = await User.find({ _id: { $in: hits.map((m) => m.id) } }).lean();
  const byId = new Map(users.map((u) => [String(u._id), u]));

  const matches = hits
    .map((m) => {
      const u = byId.get(m.id);
      if (!u) return null;
      const patient: PatientListItem = {
        ...serialize.userSummary(u),
        dateOfBirth: u.patient?.dateOfBirth?.toISOString() ?? null,
        sex: u.patient?.sex ?? 'unspecified',
        allergyCount: u.patient?.allergies?.length ?? 0,
      };
      return { patient, evidence: m.evidence };
    })
    .filter((m): m is NonNullable<typeof m> => m !== null)
    .sort((a, b) => a.patient.name.localeCompare(b.patient.name));

  await audit(req, { action: 'patients.search', resourceType: 'search', reason: `"${query}" → ${matches.length} of ${ids.length}` });
  const body: PatientSearchResult = { interpretation: out.interpretation, unmatched: out.unmatched, matches, searched: ids.length };
  res.json(body);
});

/* ---------- Chart summary ---------- */

aiRouter.post('/patients/:patientId/summary', async (req, res) => {
  await requirePermission(req, 'chart:summarize');
  const { patientId } = req.params;
  await requireChartAccess(req, patientId, 'chart.summarize');
  const [doc] = await patientDocs([new Types.ObjectId(patientId)], { notes: true, names: false });
  const out = await ml<Omit<ChartSummary, 'generatedAt'>>('/summarize', { patient: doc }, { timeoutMs: 120_000 });
  await audit(req, { action: 'chart.summarize', resourceType: 'chart', resourceId: patientId, patient: patientId, reason: out.model });
  const body: ChartSummary = { ...out, generatedAt: new Date().toISOString() };
  res.json(body);
});

/* ---------- Prescription OCR ---------- */

aiRouter.post(
  '/ocr/prescription',
  express.raw({ type: ['image/jpeg', 'image/png', 'image/webp'], limit: '8mb' }),
  async (req, res) => {
    const user = await requirePermission(req, 'ocr:prescription');
    if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
      res.status(415).json({ error: { code: 'bad_request', message: 'Upload a JPEG, PNG or WebP photo of the prescription' } });
      return;
    }
    const out = await ml<OcrPrescription>('/ocr/prescription', req.body, { contentType: req.get('content-type')! });

    // A pharmacist scanning a paper script: find the matching active prescription, if any.
    if (user.role === 'pharmacist' && out.fields.drug) {
      const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const patientIds = out.fields.patient
        ? (await User.find({ role: 'patient', name: new RegExp(`^${escape(out.fields.patient)}$`, 'i') }).select('_id').lean()).map((u) => u._id)
        : [];
      const rx = await Prescription.find({
        status: 'active',
        'medication.name': new RegExp(`^${escape(out.fields.drug)}$`, 'i'),
        ...(patientIds.length ? { patient: { $in: patientIds } } : {}),
      })
        .limit(5)
        .populate('patient', 'name email role')
        .populate('prescriber', 'name email role')
        .lean();
      out.matches = patientIds.length ? rx.map(serialize.prescription) : [];
    }
    // The image is not stored; only the fact that a scan happened is logged.
    await audit(req, { action: 'ocr.prescription', resourceType: 'ocr', reason: out.fields.drug ? `read ${out.fields.drug}` : 'no drug read' });
    res.json(out);
  },
);
