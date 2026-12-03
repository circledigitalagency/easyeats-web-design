import { Modal } from '../../components/ui/Dialog';
import { settingsApi } from './api';
import CodeForm from './CodeForm';
import type { CodeChallenge } from './types';

interface Props {
  userId: string;
  challenge: CodeChallenge;
  onVerified: (r: Awaited<ReturnType<typeof settingsApi.confirmPhoneChange>>) => void;
  onClose: () => void;
}

/** Confirms a new store phone number with the SMS code. Nothing is saved until this passes. */
export default function VerifyCodeModal({ userId, challenge, onVerified, onClose }: Props) {
  return (
    <Modal title="Confirm the number" onClose={onClose}>
      <CodeForm label="SMS code" sentTo={challenge.sentTo} expiresAt={challenge.expiresAt} onCancel={onClose} verify={async (code) => onVerified(await settingsApi.confirmPhoneChange(userId, code))} />
    </Modal>
  );
}
