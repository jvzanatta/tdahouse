export type Weekday =
  | 'MONDAY'
  | 'TUESDAY'
  | 'WEDNESDAY'
  | 'THURSDAY'
  | 'FRIDAY'
  | 'SATURDAY'
  | 'SUNDAY';

export type SortPreference = 'CREATION_ORDER' | 'ALPHABETICAL';

export interface Chore {
  id: string;
  userId: string;
  name: string;
  recurringDays: Weekday[];
  createdAt: string; // ISO-8601
}

export interface ChoreWithCompletion extends Chore {
  completedOnDate: boolean;
}

export interface CreateChoreDto {
  name: string;
  recurringDays: Weekday[];
}

export interface UpdateChoreDto {
  name?: string;
  recurringDays?: Weekday[];
}
