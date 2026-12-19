# MINT/16 · Rhythm Lab

MINT/16 is an eight-track groovebox for the Super Nintendo. Sequence four synths and four drum tracks, play chords, chain effects, and arrange patterns into songs using a standard SNES controller.

**Version 1.3** · [Download the ROM](Mint16-v1.3.sfc) · [Listen to the chord demo](Akkorde.wav) · [Build from source](#build-from-source)

![The MINT/16 sequencer showing four synth tracks and four drum tracks on a 16-step grid](Mint16.png)

## Play your first loop

1. Open [Mint16-v1.3.sfc](Mint16-v1.3.sfc) in Snes9x. Start fresh if you used an earlier version.
2. Press **Start** to play the built-in loop at 120 BPM. Press **Y** to solo the bass on track 1, then press **Y** again to hear the full mix.
3. Move down to a drum track. Use **Left/Right** to pick a step. Press **A** to add or remove a hit.
4. Press **Select** five times from the grid to open **FADERS**. Choose a channel with **Left/Right** and adjust its volume with **Up/Down**.

> **Save before you reset.** Use your emulator's save states to keep a song. MINT/16 has no battery-backed song storage. Resetting the ROM discards your edits.

## Controller guide

**Start** plays from the beginning or stops playback. **L/R** switches tracks. **Select** cycles through the eight pages in order, then returns to the grid. No button combinations are required.

In parameter menus, **Up/Down** selects a row and **Left/Right** changes its value. Hold a direction to repeat. **B** returns to the grid except on FADERS, where it controls solo. The footer shows the controls for the current page.

| Page | Controls |
| --- | --- |
| 1 · SEQUENCE | Move around the grid. **A** toggles a note, **B** edits it, **X** mutes the track, and **Y** toggles solo. |
| 2 · NOTE EDIT | Set pitch, velocity (0–15), length (1–16 steps), and synth chords. **X** deletes the note. With playback stopped, **Y** previews it. |
| 3 · SOUND | Choose an engine, preset, or drum instrument. **X** resets the sound parameters. |
| 4 · FX CHAIN | Set three effects and their depths. **X** swaps adjacent slots, including their depth settings. |
| 5 · MIXER | Set volume, pan, mute, solo, and global tempo (40–240 BPM). Pan runs from 0 (left) through 8 (center) to 16 (right). |
| 6 · FADERS | **Left/Right** selects a channel. **Up/Down** adjusts volume from 0 to 15. **A** toggles mute. **B** solos one track exclusively. |
| 7 · PATTERNS | Select a pattern. Press **A** on a command to copy, paste, transpose by an octave, or clear it. |
| 8 · SONG | Set the song length and choose a pattern for each track in each bar. |

The grid shows one bar of 16 sixteenth notes. After step 9, the labels **A–F** represent steps 10–15 and **0** represents step 16. The yellow outline marks your selection. The triangle follows playback.

## Write a chord

![The note editor showing a C major seventh chord and its four notes](Akkorde.png)

On tracks **1–4**, press **B** on a step. Opening an empty step this way creates a C3 note. Set the root in **NOTE**, then press **Up** to wrap to **CHORD**. Use **Left/Right** to choose a voicing. The editor lists the sounding notes from lowest to highest.

Try **C4** with **MAJOR 7**. Stop playback and press **Y** to hear C, E, G, and B together. Preview uses the track volume and ignores mute and solo. Back on the grid, three horizontal bars mark a chord.

| Family | Choices in the editor |
| --- | --- |
| Single note | ROOT |
| Triads and fifths | MAJOR, MINOR, PERFECT 5TH, POWER 5 |
| Sixths and sevenths | 6TH, DOMINANT 7, MAJOR 7, MINOR 7 |
| Added tones | ADD9, MIN ADD9, ADD11 |
| Extended chords | 9TH, 11TH, 13TH |
| Suspended chords | SUS2, SUS4 |
| Slash chords | MAJ / 3, MAJ / 5, MAJ / B7, MIN / B3, MIN / 5 |

The five slash voicings use fixed bass intervals. For example, **MAJ / 3** on C plays C/E. Each step stores its own chord choice. Copying or transposing a pattern preserves the voicing. Drum tracks use only the root note.

[Hear the FM chord demo](Akkorde.wav) — C major, C minor, Cmaj7, Cadd9, C13, and C/E.

### How chords fit into eight voices

Each track uses one SNES DSP voice. MINT/16 combines the notes of each chord into a looping sample at build time. All four synth tracks can play chords together while all four drum tracks remain available.

Each synthesis method has its own chord timbre. The notes in a chord share an envelope, velocity, length, volume, and pan. The tuning approximates simple frequency ratios. Single-note waveform controls and effects that rewrite waveforms do not reshape chord samples. Choose **ROOT** to return to the full single-note preset sound.

## Shape the sound

Tracks **1–4** each have access to **120 presets**, with 40 per synthesis method. Each bank includes four variations each of bass, brass, strings, keys, horn, pad, lead, pluck, organ, and bell. Attack and decay shape the envelope.

| Engine | Sound controls |
| --- | --- |
| SUBTRACT | PULSE changes the harmonic content. BRIGHT selects the cutoff of a precomputed filter curve. |
| FM | FM RATIO selects one of eight frequency ratios. BRIGHT controls modulation depth. |
| ADDITIVE | PARTIALS emphasizes a harmonic series. BRIGHT adjusts the weight of the upper harmonics. |

Tracks **5–8** each play one instrument from a **707-, 808-, or 909-inspired kit**. Each kit has a kick, snare, closed and open hats, clap, rim, two toms, cowbell, ride, crash, and shaker. Adjust tune, level, attack, and decay per track. C3 plays the drum at its base pitch.

The build generates the waveforms and drum samples mathematically. The classic drum machines are sonic references. The ROM contains no factory sample dumps.

### Effects

Each track has three slots, processed from top to bottom. Set **DEPTH** from 0 to 7, or select **OFF** to bypass a slot. Press **X** on slot 1 to swap it with slot 2. On slots 2 and 3, **X** swaps with the preceding slot.

| Group | Effects |
| --- | --- |
| Space and repeats | Echo, Delay, Reverb, Dub, Spacer |
| Motion and stereo | Wider, Tape, Phaser, Chorus |
| Tone and dynamics | Crush, De-Ess, Noise, Distort, Filter, Comp, Tube |

These are compact SNES implementations. Echo, Reverb, Dub, Spacer, and Chorus share the DSP's echo timing and feedback. Delay retriggers a held note after 1–8 video frames. Phaser uses stepped pitch modulation. De-Ess attenuates high notes. Some effects also transform single-note synth samples.

## Mix and arrange

![Eight vertical volume faders with the first synth channel selected](Mixer.png)

The **SEQUENCE** page lets you solo several tracks together. Mute takes priority. On **FADERS**, pressing **B** unmutes the selected track and solos it exclusively. Press **B** on a different channel to move the solo, or on the same channel to release it.

Each track has **16 independent patterns**. A song holds up to **16 one-bar slots**, each with its own pattern choice for all eight tracks. Set **SONG LEN** to 0 to loop the manually selected patterns.

### Make a two-bar drum variation

1. On **PATTERNS**, select track 5 and pattern 1. Choose **COPY** and press **A**.
2. Select pattern 2, choose **PASTE**, and press **A**. Press **B** to return to the grid and change a few kick hits.
3. On **SONG**, set **SONG LEN** to 2 and **EDIT SLOT** to 2. Select track 5 and set **CLIP** to 2.
4. Stop and restart playback. The kick now alternates between two patterns while the other tracks repeat their first pattern.

You can also paste across tracks. The destination keeps its own instrument and mix settings. **PASTE and CLEAR take effect immediately and cannot be undone.**

## Build from source

The [build script](build.cjs) contains the assembler, SPC700 driver, sample generator, graphics, and demo sequence. It uses only built-in Node.js modules. The build was tested with Node.js 24.

Run this command from the repository root.

```sh
node build.cjs
```

The script writes a 128 KiB LoROM image named `Mint16.sfc` in the current directory and overwrites any existing file with that name. The versioned download remains unchanged.

## Compatibility

Version 1.3 chord playback was tested on Windows with the Snes9x, Snes9x 2002, Snes9x 2005, Snes9x 2005 Plus, and Snes9x 2010 Libretro cores. PAL timing, original SNES hardware, and the Anbernic RG351M running ArkOS remain unverified.

If you hear noise after upgrading, launch the new ROM without restoring an older save state so the audio driver can initialize the echo buffer.
