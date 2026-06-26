import { ReactNode } from 'react';

import { AppModal } from './AppModal';

type FeedbackType = 'success' | 'error' | 'warning' | 'info';

type Props = {
  visible: boolean;
  type?: FeedbackType;
  title: string;
  message: string;
  children?: ReactNode;
  primaryActionLabel: string;
  secondaryActionLabel?: string;
  loadingLabel?: string;
  loading?: boolean;
  icon?: ReactNode;
  onPrimaryAction: () => void;
  onSecondaryAction?: () => void;
  onClose: () => void;
};

export function AppFeedbackModal({
  visible,
  type = 'info',
  title,
  message,
  children,
  primaryActionLabel,
  secondaryActionLabel,
  loadingLabel,
  loading,
  icon,
  onPrimaryAction,
  onSecondaryAction,
  onClose,
}: Props) {
  return (
    <AppModal
      visible={visible}
      variant={type}
      title={title}
      message={message}
      primaryLabel={primaryActionLabel}
      secondaryLabel={secondaryActionLabel}
      loadingLabel={loadingLabel}
      loading={loading}
      icon={icon}
      onPrimary={onPrimaryAction}
      onSecondary={onSecondaryAction}
      onClose={onClose}
    >
      {children}
    </AppModal>
  );
}
