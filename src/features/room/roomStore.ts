import AsyncStorage from '@react-native-async-storage/async-storage';
import { useStore } from 'zustand';

import { createRoomStore, type RoomState } from './createRoomStore';

export const roomStore = createRoomStore(AsyncStorage);

export const useRoom = <T>(pick: (state: RoomState) => T): T => useStore(roomStore.store, pick);
