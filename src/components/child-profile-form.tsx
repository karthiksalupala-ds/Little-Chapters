import Image from "next/image";

import { AiAssistedTextarea, VoiceDictatedInput } from "@/components/ai-assisted-textarea";

type ChildProfileFormProps = {
  action: (formData: FormData) => void | Promise<void>;
  error?: string;
  submitLabel: string;
  childId?: string;
  values?: { name: string; dateOfBirth: string; notes: string; photoPath?: string | null };
};

export function ChildProfileForm({ action, error, submitLabel, childId, values }: ChildProfileFormProps) {
  const dateValue = values?.dateOfBirth
    ? values.dateOfBirth
    : "";

  return (
    <form action={action} className="profile-form">
      {error ? <p className="form-alert" role="alert">{error}</p> : null}
      <div className="profile-photo-field">
        {values?.photoPath && childId ? <Image className="profile-photo-preview" src={`/api/child-photo/${childId}`} alt="" width={76} height={76} unoptimized /> : <div className="profile-photo-placeholder" aria-hidden="true">LC</div>}
        <div>
          <label className="field-label" htmlFor="photo">Profile photo <span>(optional)</span></label>
          <input className="profile-file-input" id="photo" name="photo" type="file" accept="image/jpeg,image/png,image/webp" />
          <p>JPG, PNG or WebP · 5 MB maximum</p>
        </div>
      </div>
      <div className="profile-fields">
        <div className="field">
          <label className="field-label" htmlFor="name">Child&apos;s name</label>
          <VoiceDictatedInput context="profile" className="field-input" id="name" name="name" required minLength={2} maxLength={80} defaultValue={values?.name ?? ""} placeholder="Child's name" />
        </div>
        <div className="field">
          <label className="field-label" htmlFor="dateOfBirth">Date of birth</label>
          <input className="field-input" id="dateOfBirth" name="dateOfBirth" type="date" required max={new Date().toISOString().slice(0, 10)} defaultValue={dateValue} />
        </div>
      </div>
      <div className="field">
        <label className="field-label" htmlFor="notes">A short description <span>(optional)</span></label>
        <AiAssistedTextarea context="profile" voiceInput className="field-input profile-textarea" id="notes" name="notes" maxLength={500} defaultValue={values?.notes ?? ""} placeholder="A few words about their personality, interests or this chapter..." />
      </div>
      <button className="button button-primary profile-submit" type="submit">{submitLabel}</button>
    </form>
  );
}
