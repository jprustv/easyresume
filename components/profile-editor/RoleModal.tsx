import React, { useState } from 'react';
import { useLanguage } from '../../contexts/LanguageContext';
import analytics from '../../lib/analytics';

interface RoleModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (title: string) => void;
}

const RoleModal: React.FC<RoleModalProps> = ({ open, onClose, onSubmit }) => {
  const { t } = useLanguage();
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);

  React.useEffect(() => {
    if (open) {
      try { analytics.trackEvent('role_modal_open'); } catch (e) {}
      setValue('');
      setError(null);
    }
  }, [open]);

  const handleSubmit = () => {
    if (!value.trim()) {
      setError(t('profileEditor.roleModal.required'));
      return;
    }
    try { analytics.trackEvent('role_modal_submit', { title: value }); } catch (e) {}
    onSubmit(value.trim());
    onClose();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSubmit();
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="bg-white rounded-lg w-full max-w-md p-6 shadow-lg">
        <h3 className="text-lg font-semibold mb-2">{t('profileEditor.roleModal.title')}</h3>
        <p className="text-sm text-gray-500 mb-4">{t('profileEditor.revamp.skillsSuggestedTitle')} {t('profileEditor.roleModal.placeholder')}</p>
        <input autoFocus value={value} onChange={(e) => setValue(e.target.value)} placeholder={t('profileEditor.roleModal.placeholder')} className="w-full border p-2 rounded mb-2 focus:ring-linkedin" onKeyDown={handleKeyDown} />
        {error && <p className="text-sm text-red-600">{error}</p>}
        <div className="mt-4 flex justify-end gap-2">
          <button onClick={onClose} className="px-4 py-2 rounded border">Cancel</button>
          <button onClick={handleSubmit} className="px-4 py-2 rounded bg-primary text-white">{t('profileEditor.roleModal.submit')}</button>
        </div>
      </div>
    </div>
  );
};

export default RoleModal;
