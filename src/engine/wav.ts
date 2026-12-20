/**
 * Minimal RIFF/WAVE encoder: Float32 channels -> 16-bit PCM little-endian.
 * No dependencies. Samples are clamped to [-1, 1] before quantisation.
 */

export const SAMPLE_RATE = 44100;

export function encodeWav(channels: Float32Array[], sampleRate = SAMPLE_RATE): Buffer {
  if (channels.length < 1 || channels.length > 2) {
    throw new Error(`encodeWav: expected 1 or 2 channels, got ${channels.length}`);
  }
  const numChannels = channels.length;
  const numFrames = channels[0].length;
  for (const ch of channels) {
    if (ch.length !== numFrames) throw new Error("encodeWav: channel lengths differ");
  }
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const dataSize = numFrames * blockAlign;
  const buf = Buffer.alloc(44 + dataSize);

  // RIFF chunk descriptor
  buf.write("RIFF", 0, "ascii");
  buf.writeUInt32LE(36 + dataSize, 4);
  buf.write("WAVE", 8, "ascii");
  // fmt sub-chunk
  buf.write("fmt ", 12, "ascii");
  buf.writeUInt32LE(16, 16); // PCM fmt chunk size
  buf.writeUInt16LE(1, 20); // audio format 1 = PCM
  buf.writeUInt16LE(numChannels, 22);
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * blockAlign, 28); // byte rate
  buf.writeUInt16LE(blockAlign, 32);
  buf.writeUInt16LE(16, 34); // bits per sample
  // data sub-chunk
  buf.write("data", 36, "ascii");
  buf.writeUInt32LE(dataSize, 40);

  let offset = 44;
  for (let i = 0; i < numFrames; i++) {
    for (let c = 0; c < numChannels; c++) {
      let s = channels[c][i];
      if (!Number.isFinite(s)) s = 0;
      if (s > 1) s = 1;
      else if (s < -1) s = -1;
      buf.writeInt16LE(Math.round(s * 32767), offset);
      offset += 2;
    }
  }
  return buf;
}
