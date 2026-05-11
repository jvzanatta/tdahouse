import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

export const Storage = {
  getValue(key: string): Promise<string | null> {
    if (Platform.OS === "web") {
      return AsyncStorage.getItem(key);
    } else {
      return SecureStore.getItemAsync(key);
    }
  },

  setValue(key: string, value: string): Promise<void> {
    if (Platform.OS === "web") {
      return AsyncStorage.setItem(key, value);
    } else {
      return SecureStore.setItemAsync(key, value);
    }
  },

  deleteValue(key: string): Promise<void> {
    if (Platform.OS === "web") {
      return AsyncStorage.removeItem(key);
    } else {
      return SecureStore.deleteItemAsync(key);
    }
  },

  getAllKeys(): Promise<string[]> {
    if (Platform.OS === "web") {
      return AsyncStorage.getAllKeys();
    } else {
      // SecureStore doesn't have a way to list all keys, so we have to keep track of them manually.
      return this.getValue("keys").then((keysStr) => {
        if (!keysStr) return [];
        return JSON.parse(keysStr);
      });
    }
  },
};
