export type InviteStatus = 'pending' | 'accepted' | 'cancelled' | 'expired';

export interface GroupInvitation {
  id: string;
  groupId: string;
  email: string;
  status: InviteStatus;
  expiresAt: string;
  createdAt: string;
}

export interface SendInviteDto {
  email: string;
}
