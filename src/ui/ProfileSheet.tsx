import { useState } from 'react';
import type { Profile } from '../store/types';
import { X } from './Icons';

interface ProfileSheetProps {
  profile: Profile;
  note?: string | null;
  onSave: (updates: Partial<Profile>) => void;
  onClose: () => void;
}

export function ProfileSheet({
  profile,
  note,
  onSave,
  onClose,
}: ProfileSheetProps) {
  const [patientName, setPatientName] = useState(profile.patientName);
  const [familyName, setFamilyName] = useState(profile.familyName);
  const [relation, setRelation] = useState(profile.relation);
  const [familyMobile, setFamilyMobile] = useState(profile.familyMobile);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    onSave({
      patientName: patientName.trim() || 'Ramesh ji',
      familyName: familyName.trim() || 'Sunita',
      relation: relation.trim() || 'Beti',
      familyMobile: familyMobile.trim(),
    });
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Profile"
    >
      <div className="w-full max-w-md rounded-card bg-screen text-ink p-6 shadow-2xl border border-ink/10">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-2xl font-bold">Profile</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Band karein"
            className="w-11 h-11 rounded-full bg-chip-grey flex items-center justify-center hover:bg-ink/15"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {note ? (
          <div className="mb-4 rounded-2xl bg-alert-bg text-alert px-4 py-3 text-base font-semibold">
            {note}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-base font-semibold text-ink-muted mb-1">
              Mareez ka naam
            </label>
            <input
              type="text"
              value={patientName}
              onChange={(e) => setPatientName(e.target.value)}
              className="w-full rounded-2xl border border-ink/15 bg-white px-4 py-3 text-[20px] font-medium focus:outline-none focus:ring-2 focus:ring-teal"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-base font-semibold text-ink-muted mb-1">
                Parivaar ka naam
              </label>
              <input
                type="text"
                value={familyName}
                onChange={(e) => setFamilyName(e.target.value)}
                className="w-full rounded-2xl border border-ink/15 bg-white px-4 py-3 text-[20px] font-medium focus:outline-none focus:ring-2 focus:ring-teal"
              />
            </div>
            <div>
              <label className="block text-base font-semibold text-ink-muted mb-1">
                Rishta
              </label>
              <input
                type="text"
                value={relation}
                onChange={(e) => setRelation(e.target.value)}
                className="w-full rounded-2xl border border-ink/15 bg-white px-4 py-3 text-[20px] font-medium focus:outline-none focus:ring-2 focus:ring-teal"
              />
            </div>
          </div>

          <div>
            <label className="block text-base font-semibold text-ink-muted mb-1">
              Family mobile number
            </label>
            <input
              type="tel"
              value={familyMobile}
              placeholder="9876543210"
              onChange={(e) => setFamilyMobile(e.target.value)}
              className="w-full rounded-2xl border border-ink/15 bg-white px-4 py-3 text-[20px] font-medium focus:outline-none focus:ring-2 focus:ring-teal"
            />
          </div>

          {profile.code ? (
            <div className="rounded-2xl bg-marigold-soft px-4 py-3 flex items-center justify-between">
              <span className="text-base font-semibold text-ink-muted">
                Family code
              </span>
              <span className="text-2xl font-bold tracking-widest text-ink">
                {profile.code}
              </span>
            </div>
          ) : null}

          <button
            type="submit"
            className="w-full min-h-[64px] rounded-full bg-teal text-white text-[20px] font-bold hover:bg-teal-dark transition-colors"
          >
            Save karein
          </button>
        </form>
      </div>
    </div>
  );
}
