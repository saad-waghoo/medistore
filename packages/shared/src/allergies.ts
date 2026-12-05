/**
 * Allergy screening. A plain name match misses the dangerous cases: someone
 * allergic to penicillin must also be warned about amoxicillin. This is a small
 * illustrative class table, not a clinical drug database. A real deployment
 * would use RxNorm or a commercial interaction service.
 */
import type { Allergy } from './schemas';

export const DRUG_CLASSES: Record<string, string[]> = {
  penicillin: ['penicillin', 'amoxicillin', 'ampicillin', 'piperacillin', 'dicloxacillin', 'nafcillin', 'oxacillin', 'augmentin'],
  cephalosporin: ['cephalexin', 'cefazolin', 'ceftriaxone', 'cefuroxime', 'cefdinir', 'cefepime'],
  sulfonamide: ['sulfamethoxazole', 'sulfasalazine', 'sulfadiazine', 'bactrim', 'septra', 'co-trimoxazole'],
  nsaid: ['ibuprofen', 'naproxen', 'diclofenac', 'aspirin', 'ketorolac', 'celecoxib', 'indomethacin', 'meloxicam'],
  opioid: ['morphine', 'codeine', 'oxycodone', 'hydrocodone', 'hydromorphone', 'fentanyl', 'tramadol'],
  statin: ['atorvastatin', 'simvastatin', 'rosuvastatin', 'pravastatin', 'lovastatin'],
  'ace inhibitor': ['lisinopril', 'enalapril', 'ramipril', 'captopril', 'benazepril'],
  macrolide: ['erythromycin', 'azithromycin', 'clarithromycin'],
  fluoroquinolone: ['ciprofloxacin', 'levofloxacin', 'moxifloxacin'],
  tetracycline: ['tetracycline', 'doxycycline', 'minocycline'],
};

const norm = (s: string) => s.toLowerCase().trim();

/** Every class a drug or allergen name belongs to (the class name itself counts). */
function classesOf(name: string): string[] {
  const n = norm(name);
  return Object.entries(DRUG_CLASSES)
    .filter(([cls, members]) => n.includes(cls) || cls.includes(n) || members.some((m) => n.includes(m)))
    .map(([cls]) => cls);
}

export interface AllergyMatch extends Allergy {
  /** Why it matched: the shared drug class, or 'name' for a direct match. */
  via: string;
}

export function findAllergyMatches(medication: string, allergies: Allergy[]): AllergyMatch[] {
  const med = norm(medication);
  const medClasses = classesOf(med);
  const out: AllergyMatch[] = [];
  for (const a of allergies) {
    const sub = norm(a.substance);
    if (sub.length < 3) continue;
    if (med.includes(sub) || sub.includes(med)) {
      out.push({ ...a, via: 'name' });
      continue;
    }
    const shared = classesOf(sub).find((c) => medClasses.includes(c));
    if (shared) out.push({ ...a, via: shared });
  }
  return out;
}
