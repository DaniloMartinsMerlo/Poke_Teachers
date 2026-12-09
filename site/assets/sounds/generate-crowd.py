#!/usr/bin/env python3
"""Regenerate the synthesized crowd layers with FFmpeg's built-in Flite filter."""

from pathlib import Path
import subprocess
import tempfile


SAMPLE_RATE = 24000
ROOT = Path(__file__).resolve().parent

AMBIENT_VOICES = (
    ("awb", "Oh! Yeah! Woo! Ah! Ooh! Yeah!", 0.91, 0, 0.08, 0.16),
    ("kal", "Ah! Woo! Ooh! Yeah! Come on!", 1.04, 280, 0.78, 0.14),
    ("kal16", "Yeah! Woo! Ah! Ooh! Yeah!", 0.96, 510, 0.34, 0.15),
    ("rms", "Oh! Yeah! Woo! Ooh! Ah!", 1.08, 170, 0.9, 0.14),
    ("slt", "Woo! Yay! Oh! Yeah! Ah!", 0.92, 430, 0.2, 0.15),
    ("awb", "Ah! Ooh! Woo! Yeah! Oh!", 1.06, 650, 0.66, 0.13),
    ("slt", "Yeah! Ah! Woo! Ooh! Yay!", 1.02, 90, 0.44, 0.14),
    ("rms", "Woo! Oh! Yeah! Ah! Ooh!", 0.94, 360, 0.58, 0.14),
)

CHEER_VOICES = (
    ("awb", "Woo! Yeah!", 0.9, 0, 0.12, 0.34),
    ("kal", "Yeah!", 1.08, 80, 0.82, 0.32),
    ("slt", "Yay! Woo!", 0.96, 180, 0.24, 0.32),
    ("rms", "Ah! Woo!", 0.88, 260, 0.9, 0.3),
    ("kal16", "Yeah! Woo!", 1.1, 350, 0.38, 0.3),
    ("awb", "Woo!", 1.02, 430, 0.64, 0.3),
)

OOH_VOICES = (
    ("awb", "Oh no!", 0.86, 0, 0.16, 0.3),
    ("kal", "Ooh!", 0.92, 60, 0.82, 0.3),
    ("slt", "Aww!", 0.88, 120, 0.28, 0.28),
    ("rms", "Oh!", 0.84, 180, 0.92, 0.28),
    ("kal16", "Ooh!", 0.9, 240, 0.42, 0.28),
    ("awb", "Ah!", 0.86, 300, 0.68, 0.26),
)


def synthesize_voice(directory, index, voice, words):
    output = directory / f"voice-{index}.wav"
    subprocess.run(
        [
            "ffmpeg", "-hide_banner", "-loglevel", "error", "-y",
            "-f", "lavfi", "-i", f"flite=voice={voice}:text={words}",
            "-ar", str(SAMPLE_RATE), "-ac", "1", "-c:a", "pcm_s16le", str(output),
        ],
        check=True,
    )
    return output


def render_mix(directory, name, voices, duration, looping, reaction):
    tracks = [
        synthesize_voice(directory, index, voice, words)
        for index, (voice, words, *_rest) in enumerate(voices)
    ]
    command = ["ffmpeg", "-hide_banner", "-loglevel", "error", "-y"]
    for track in tracks:
        if looping:
            command.extend(["-stream_loop", "-1"])
        command.extend(["-i", str(track)])

    filters = []
    labels = []
    for index, (_voice, _words, pitch, delay, pan, volume) in enumerate(voices):
        left, right = 1 - pan, pan
        label = f"voice{index}"
        filters.append(
            f"[{index}:a]asetrate={SAMPLE_RATE}*{pitch},aresample={SAMPLE_RATE},"
            f"highpass=f=130,lowpass=f=3500,volume={volume},adelay={delay},"
            f"pan=stereo|c0={left:.2f}*c0|c1={right:.2f}*c0,"
            f"apad=whole_dur={duration},atrim=duration={duration}[{label}]"
        )
        labels.append(f"[{label}]")

    final_filter = (
        f"{''.join(labels)}amix=inputs={len(labels)}:duration=longest:normalize=0:dropout_transition=0,"
        "aecho=0.85:0.62:65|135|220:0.16|0.1|0.05"
    )
    if reaction:
        final_filter += f",afade=t=out:st={duration - 0.35}:d=0.35"
    filters.append(    f"{final_filter},volume={5 if reaction else 10},alimiter=limit=0.88[out]")
    command.extend([
        "-filter_complex", ";".join(filters),
        "-map", "[out]", "-t", str(duration), "-ar", str(SAMPLE_RATE), "-ac", "2",
        "-c:a", "libmp3lame", "-b:a", "128k", str(ROOT / name),
    ])
    subprocess.run(command, check=True)


def main():
    with tempfile.TemporaryDirectory(prefix="poke-teachers-crowd-") as temp:
        directory = Path(temp)
        render_mix(directory, "crowd-ambient.mp3", AMBIENT_VOICES, 12, True, False)
        render_mix(directory, "crowd-cheer.mp3", CHEER_VOICES, 2.2, False, True)
        render_mix(directory, "crowd-ooh.mp3", OOH_VOICES, 1.8, False, True)


if __name__ == "__main__":
    main()
