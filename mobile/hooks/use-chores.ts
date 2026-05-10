import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { get, post, patch, put, del } from '../services/api';
import { alarmScheduler } from '../services/alarm-scheduler';
import type { ChoreWithCompletion, CreateChoreDto, UpdateChoreDto } from '@shared/chore';
import type { UpsertCompletionDto } from '@shared/completion';

const choreKeys = {
  forDate: (date: string) => ['chores', date] as const,
};

export function useChoresForDate(date: string, hasSharedGroups = false) {
  return useQuery({
    queryKey: choreKeys.forDate(date),
    queryFn: () => get<ChoreWithCompletion[]>(`/chores?date=${date}`),
    placeholderData: (prev) => prev,
    refetchInterval: hasSharedGroups ? 5000 : false,
  });
}

export function useCreateChore() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: CreateChoreDto) => post<ChoreWithCompletion>('/chores', dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chores'] });
    },
  });
}

export function useUpdateChore() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, dto }: { id: string; dto: UpdateChoreDto }) =>
      patch<ChoreWithCompletion>(`/chores/${id}`, dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['chores'] });
    },
  });
}

export function useDeleteChore() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => del<void>(`/chores/${id}`),
    onSuccess: (_data, id) => {
      void alarmScheduler.cancelAllAlarmsForChore(id);
      queryClient.invalidateQueries({ queryKey: ['chores'] });
    },
  });
}

export function useToggleCompletion(choreId: string, date: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (dto: UpsertCompletionDto) =>
      put<unknown>(`/chores/${choreId}/completions/${date}`, dto),
    onMutate: async ({ completed }) => {
      await queryClient.cancelQueries({ queryKey: choreKeys.forDate(date) });
      const previous = queryClient.getQueryData<ChoreWithCompletion[]>(
        choreKeys.forDate(date),
      );
      queryClient.setQueryData<ChoreWithCompletion[]>(
        choreKeys.forDate(date),
        (old) =>
          old?.map((c) =>
            c.id === choreId ? { ...c, completedOnDate: completed } : c,
          ) ?? [],
      );
      return { previous };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.previous) {
        queryClient.setQueryData(choreKeys.forDate(date), ctx.previous);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: choreKeys.forDate(date) });
    },
  });
}
