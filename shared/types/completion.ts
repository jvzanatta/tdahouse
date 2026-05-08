export interface ChoreCompletion {
  choreId: string;
  date: string; // YYYY-MM-DD
  completed: boolean;
}

export interface UpsertCompletionDto {
  completed: boolean;
}
