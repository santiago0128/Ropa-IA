import AsyncStorage from '@react-native-async-storage/async-storage';

const setItem = (key: string, value: string): Promise<void> =>
  AsyncStorage.setItem(key, value);

const getItem = (key: string): Promise<string | null> =>
  AsyncStorage.getItem(key);

const deleteItem = (key: string): Promise<void> =>
  AsyncStorage.removeItem(key);

export default { setItem, getItem, deleteItem };
