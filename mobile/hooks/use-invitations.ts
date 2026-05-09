import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { del, get, post } from '../services/api';
import type { GroupInvitation, SendInviteDto } from '@shared/invitation';

const invitationKeys = {
  group: (groupId: string) => ['invitations', groupId] as const,
};

export function useSendInvite(groupId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: SendInviteDto) =>
      post<GroupInvitation>(`/groups/${groupId}/invitations`, dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: invitationKeys.group(groupId) });
    },
  });
}

export function useGroupInvitations(groupId: string) {
  return useQuery({
    queryKey: invitationKeys.group(groupId),
    queryFn: () => get<GroupInvitation[]>(`/groups/${groupId}/invitations`),
  });
}

export function useCancelInvite(groupId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (invitationId: string) =>
      del<void>(`/groups/${groupId}/invitations/${invitationId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: invitationKeys.group(groupId) });
    },
  });
}

export function useResendInvite(groupId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (invitationId: string) =>
      post<GroupInvitation>(
        `/groups/${groupId}/invitations/${invitationId}/resend`,
        {},
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: invitationKeys.group(groupId) });
    },
  });
}
