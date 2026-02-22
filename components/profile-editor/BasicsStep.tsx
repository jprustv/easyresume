import React, { useRef, useState } from 'react';
import { useLanguage } from '../../contexts/LanguageContext';
import { ProfileData } from '../../types';
import { User, Upload } from 'lucide-react';
import BulletInput from './BulletInput';
import { resizeImageToDataUrl } from '../../lib/image';

interface BasicsStepProps {
  visible: boolean;
  data: ProfileData;
  onFieldChange: (field: keyof ProfileData, value: any) => void;
}

const BasicsStep: React.FC<BasicsStepProps> = ({ visible, data, onFieldChange }) => {
  const { t } = useLanguage();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [processingAvatar, setProcessingAvatar] = useState(false);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setProcessingAvatar(true);
      const dataUrl = await resizeImageToDataUrl(file, 256, 'image/webp', 0.8);
      onFieldChange('avatarUrl', dataUrl);
    } catch (err) {
      console.error('[BasicsStep] handlePhotoUpload resize error:', err);
      const reader = new FileReader();
      reader.onloadend = () => { onFieldChange('avatarUrl', reader.result as string); };
      reader.readAsDataURL(file);
    } finally {
      setProcessingAvatar(false);
    }
  };

  return (
    <div className={`${!visible ? 'hidden' : ''} grid grid-cols-1 gap-6`}>
      {/* Why microcopy for Basics */}
      <p className="text-sm text-gray-500">{t('profileEditor.revamp.why.basics')}</p>

      {/* Photo Upload Section */}
      <div className="flex items-center gap-6 p-4 bg-gray-50 rounded-lg border border-gray-200">
        <div className="shrink-0">
          {data.avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={data.avatarUrl} alt={t('profileEditorAlt.profileImageAlt')} className="w-20 h-20 rounded-full object-cover border-2 border-white shadow-sm" />
          ) : (
            <div className="w-20 h-20 rounded-full bg-gray-200 flex items-center justify-center text-gray-400">
              <User size={32} />
            </div>
          )}
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">{t('profileEditor.profilePhoto')}</label>
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={processingAvatar}
            className={`text-sm flex items-center gap-2 bg-white px-3 py-2 border rounded hover:bg-gray-50 text-gray-700 font-medium shadow-sm transition-colors ${processingAvatar ? 'opacity-60 cursor-not-allowed pointer-events-none' : ''}`}
          >
            <Upload size={14} />
            <span>{processingAvatar ? t('profileEditor.processing') : t('profileEditor.uploadPhoto')}</span>
          </button>
          <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handlePhotoUpload} />
          <p className="text-xs text-gray-500 mt-1">{t('profileEditor.recommendedAvatarText')}</p>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700">{t('profileEditor.fullName')}</label>
        <input type="text" className="mt-1 block w-full rounded-md border-gray-300 shadow-sm border p-2 focus:ring-linkedin focus:border-linkedin"
          value={data.fullName} onChange={(e) => onFieldChange('fullName', e.target.value)} />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700">{t('profileEditor.email')}</label>
          <input type="email" className="mt-1 block w-full rounded-md border-gray-300 shadow-sm border p-2 focus:ring-linkedin focus:border-linkedin"
            value={data.email} onChange={(e) => onFieldChange('email', e.target.value)} />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">{t('profileEditor.phone')}</label>
          <input type="tel" className="mt-1 block w-full rounded-md border-gray-300 shadow-sm border p-2 focus:ring-linkedin focus:border-linkedin"
            value={data.phone} onChange={(e) => onFieldChange('phone', e.target.value)} />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700">{t('profileEditor.location')}</label>
        <input type="text" className="mt-1 block w-full rounded-md border-gray-300 shadow-sm border p-2 focus:ring-linkedin focus:border-linkedin"
          value={data.location} onChange={(e) => onFieldChange('location', e.target.value)} placeholder={t('profileEditor.locationPlaceholder')} />
      </div>

      <div>
        <label htmlFor="profile-age" className="block text-sm font-medium text-gray-700">{t('profileEditor.age')}</label>
        <input
          id="profile-age"
          type="number"
          min={0}
          max={120}
          className="mt-1 block w-full rounded-md border-gray-300 shadow-sm border p-2 focus:ring-linkedin focus:border-linkedin"
          value={data.age !== undefined && data.age !== null ? String(data.age) : ''}
          onChange={(e) => {
            const v = String(e.target.value || '').trim();
            if (v === '') return onFieldChange('age', undefined);
            const n = Number(v);
            if (Number.isNaN(n)) return onFieldChange('age', undefined);
            const ageInt = Math.max(0, Math.min(120, Math.floor(n)));
            onFieldChange('age', ageInt);
          }}
          placeholder={t('profileEditor.age')}
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700">{t('profileEditor.linkedinUrl')}</label>
          <input type="url" className="mt-1 block w-full rounded-md border-gray-300 shadow-sm border p-2 focus:ring-linkedin focus:border-linkedin"
            value={data.linkedinUrl || ''} onChange={(e) => onFieldChange('linkedinUrl', e.target.value)} />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">{t('profileEditor.portfolioUrl')}</label>
          <input type="url" className="mt-1 block w-full rounded-md border-gray-300 shadow-sm border p-2 focus:ring-linkedin focus:border-linkedin"
            value={data.portfolioUrl || ''} onChange={(e) => onFieldChange('portfolioUrl', e.target.value)} />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700">{t('profileEditor.currentRole')}</label>
          <input type="text" className="mt-1 block w-full rounded-md border-gray-300 shadow-sm border p-2 focus:ring-linkedin focus:border-linkedin"
            value={data.role} onChange={(e) => onFieldChange('role', e.target.value)} />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700">{t('profileEditor.aboutMe')}</label>
        <div className="relative">
          <div className="mb-2 text-sm text-gray-600 italic">{t('profileEditor.revamp.dumpBanner')}</div>
          <BulletInput
            value={data.aboutBullets || []}
            onChange={(items) => onFieldChange('aboutBullets', items)}
            placeholder={t('profileEditor.revamp.experienceBulletsPlaceholder')}
            pasteAsSingle={true}
          />
        </div>
      </div>
    </div>
  );
};

export default BasicsStep;
