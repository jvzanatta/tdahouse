import { Storage } from "../helpers/storage";

const STORAGE_KEY = "group_collapse_state";

export async function getCollapseState(): Promise<Record<string, boolean>> {
  const raw = await Storage.getValue(STORAGE_KEY);
  return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
}

export async function setGroupCollapsed(
  groupId: string,
  collapsed: boolean,
): Promise<void> {
  const state = await getCollapseState();
  state[groupId] = collapsed;
  await Storage.setValue(STORAGE_KEY, JSON.stringify(state));
}
