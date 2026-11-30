import type { ComponentRef, RefObject } from 'react';
import type { View } from 'react-native';

/** Web: no native share of images — the screen asks the user to screenshot instead. */
export async function shareImage(_ref: RefObject<ComponentRef<typeof View> | null>): Promise<boolean> { return false; }
