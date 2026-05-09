import React, { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import { GroupHeader } from './group-header';
import { ChoreRow } from './chore-row';
import {
  getCollapseState,
  setGroupCollapsed,
} from '../../services/groups-storage';
import type { Group } from '@shared/group';
import type { ChoreWithCompletion } from '@shared/chore';

interface Props {
  group: Group;
  chores: ChoreWithCompletion[];
  date: string;
}

export function GroupSection({ group, chores, date }: Props) {
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    getCollapseState().then((state) => {
      setCollapsed(state[group.id] ?? false);
    });
  }, [group.id]);

  const handleToggle = useCallback(async () => {
    const next = !collapsed;
    setCollapsed(next);
    await setGroupCollapsed(group.id, next);
  }, [collapsed, group.id]);

  return (
    <View>
      <GroupHeader
        groupId={group.id}
        name={group.name}
        choreCount={chores.length}
        collapsed={collapsed}
        onToggle={handleToggle}
      />
      {!collapsed &&
        chores.map((chore) => (
          <ChoreRow key={chore.id} chore={chore} date={date} />
        ))}
    </View>
  );
}
