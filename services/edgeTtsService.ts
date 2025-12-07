// This service has been deprecated in favor of Native Browser TTS (nativeTtsService.ts)
// to ensure stability and zero network errors.
export const synthesizeMixedAudio = async (text: string, gender: 'MALE' | 'FEMALE'): Promise<Blob> => {
  throw new Error("Edge TTS is disabled.");
};
