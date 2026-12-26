//
//  iamngoni.dev
//  voice.ts
//
//  Created by Ngonidzashe Mangudya on 26/12/2026.
//  Copyright (c) 2026 Codecraft Solutions.
//
/** Lets the keys of the mbira be heard. A page may only make a sound after somebody has pressed something, so it waits for that. */
import { strike } from "./note";

export class Voice {
  private room: AudioContext | null = null;
  private way: AudioNode | null = null;
  private readonly sounds = new Map<number, AudioBuffer>();

  play(pitch: number): void {
    const room = this.open();
    if (!room) return;
    const begin = () => {
      const key = room.createBufferSource();
      key.buffer = this.soundOf(pitch, room);
      key.connect(this.way!);
      key.start();
    };
    if (room.state === "running") begin();
    else room.resume().then(begin, () => {});
  }

  close(): void {
    void this.room?.close();
    this.room = null;
    this.sounds.clear();
  }

  private open(): AudioContext | null {
    if (!this.room && "AudioContext" in window) {
      this.room = new AudioContext({ latencyHint: "interactive" });
      // Many keys at once stay as loud as a few
      const press = this.room.createDynamicsCompressor();
      const loud = this.room.createGain();
      loud.gain.value = 0.5;
      loud.connect(press).connect(this.room.destination);
      this.way = loud;
    }
    return this.room;
  }

  private soundOf(pitch: number, room: AudioContext): AudioBuffer {
    let sound = this.sounds.get(pitch);
    if (!sound) {
      const samples = strike(pitch, room.sampleRate);
      sound = room.createBuffer(1, samples.length, room.sampleRate);
      sound.copyToChannel(samples, 0);
      this.sounds.set(pitch, sound);
    }
    return sound;
  }
}
