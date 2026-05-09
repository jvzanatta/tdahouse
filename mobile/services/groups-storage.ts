import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = 'group_collapse_state';

export async function getCollapseState(): Promise<Record<string, boolean>> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
}

export async function setGroupCollapsed(
  groupId: string,
  collapsed: boolean,
): Promise<void> {
  const state = await getCollapseState();
  state[groupId] = collapsed;
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}
