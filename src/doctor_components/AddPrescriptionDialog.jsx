import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/doctor_components/ui/dialog";
import { Button } from "@/doctor_components/ui/button";
import { Input } from "@/doctor_components/ui/input";
import { Textarea } from "@/doctor_components/ui/textarea";
import { Label } from "@/doctor_components/ui/label";
import { toast } from "sonner";

const prescriptionSchema = z.object({
  patientName: z
    .string()
    .min(2, "Patient name must be at least 2 characters")
    .max(100)
    .optional(),
  medicationName: z
    .string()
    .min(2, "Medication name must be at least 2 characters")
    .max(200),
  dosage: z.string().min(1, "Dosage is required").max(100),
  duration: z.string().min(1, "Duration is required").max(100),
  instructions: z
    .string()
    .max(1000, "Instructions must be less than 1000 characters")
    .optional(),
});

export function AddPrescriptionDialog({ open, onOpenChange, onSubmit: onSubmitProp, patientName }) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(prescriptionSchema),
  });

  const onSubmit = async (data) => {
    try {
      // Call the parent's onSubmit handler if provided
      if (onSubmitProp) {
        await onSubmitProp(data);
      }
      
      toast.success("Prescription added successfully!");
      reset();
      onOpenChange(false);
    } catch (error) {
      console.error("Error adding prescription:", error);
      toast.error("Failed to add prescription");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Add New Prescription</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {!patientName && (
            <div className="space-y-2">
              <Label htmlFor="patientName">Patient Name</Label>
              <Input
                id="patientName"
                placeholder="Enter patient name"
                {...register("patientName")}
              />
              {errors.patientName && (
                <p className="text-sm text-destructive">
                  {errors.patientName.message}
                </p>
              )}
            </div>
          )}

          {patientName && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
              <p className="text-sm text-gray-600">Prescription for:</p>
              <p className="font-semibold text-gray-900">{patientName}</p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="medicationName">Medicine Name</Label>
              <Input
                id="medicationName"
                placeholder="Enter medicine name"
                {...register("medicationName")}
              />
              {errors.medicationName && (
                <p className="text-sm text-destructive">
                  {errors.medicationName.message}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="dosage">Dosage</Label>
              <Input
                id="dosage"
                placeholder="e.g., 500mg"
                {...register("dosage")}
              />
              {errors.dosage && (
                <p className="text-sm text-destructive">
                  {errors.dosage.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="duration">Duration</Label>
              <Input
                id="duration"
                placeholder="e.g., 7 days"
                {...register("duration")}
              />
              {errors.duration && (
                <p className="text-sm text-destructive">
                  {errors.duration.message}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="instructions">Instructions (Optional)</Label>
            <Textarea
              id="instructions"
              placeholder="Additional instructions or notes"
              rows={4}
              {...register("instructions")}
            />
            {errors.instructions && (
              <p className="text-sm text-destructive">{errors.instructions.message}</p>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit">Save Prescription</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
