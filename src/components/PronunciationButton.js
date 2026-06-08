import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAudioPlayer, useAudioPlayerStatus } from "expo-audio";

export default function PronunciationButton({ item, compact = false, theme }) {
  const [error, setError] = useState("");
  const audioUri = item?.audio || "";
  const player = useAudioPlayer({ uri: audioUri }, { downloadFirst: true });
  const status = useAudioPlayerStatus(player);
  const styles = createStyles(theme);
  const hasStarted =
    status?.playing ||
    (status?.currentTime > 0 && status?.currentTime < status?.duration);

  useEffect(() => {
    if (
      (audioUri && status?.didJustFinish) ||
      (audioUri &&
        !status?.playing &&
        status?.duration > 0 &&
        status?.currentTime >= status.duration)
    ) {
      player.pause();
      player.seekTo(0).catch(() => {});
    }
  }, [
    audioUri,
    player,
    status?.currentTime,
    status?.didJustFinish,
    status?.duration,
    status?.playing
  ]);

  if (!audioUri) {
    return null;
  }

  const playAudio = async () => {
    setError("");

    try {
      if (status?.duration && status.currentTime >= status.duration) {
        await player.seekTo(0);
      }

      player.play();
    } catch {
      setError("Audio playback failed.");
    }
  };

  const pauseAudio = () => {
    setError("");

    try {
      player.pause();
    } catch {
      setError("Audio playback failed.");
    }
  };

  const stopPlayback = async () => {
    setError("");

    try {
      player.pause();
      await player.seekTo(0);
    } catch {
      setError("Audio playback failed.");
    }
  };

  return (
    <View style={[styles.container, compact && styles.compactContainer]}>
      <Text style={styles.originLabel}>
        {item.origin}
        {item.phoneticText ? ` ${item.phoneticText}` : ""}
      </Text>

      <View style={[styles.wrapper, compact && styles.compactWrapper]}>
        <Pressable
          accessibilityLabel={`Play pronunciation ${item.label}`}
          disabled={status?.isBuffering || status?.playing}
          onPress={playAudio}
          style={({ pressed }) => [
            compact ? styles.iconButton : styles.controlButton,
            status?.playing && styles.disabledButton,
            pressed && styles.pressed
          ]}
        >
          {status?.isBuffering ? (
            <ActivityIndicator color={theme.accent} size="small" />
          ) : (
            <Ionicons color={theme.accent} name="play" size={20} />
          )}
          {!compact ? (
            <Text numberOfLines={1} style={styles.controlLabel}>
              Play
            </Text>
          ) : null}
        </Pressable>

        <Pressable
          accessibilityLabel={`Pause pronunciation ${item.label}`}
          disabled={!status?.playing}
          onPress={pauseAudio}
          style={({ pressed }) => [
            compact ? styles.iconButton : styles.controlButton,
            !status?.playing && styles.disabledButton,
            pressed && styles.pressed
          ]}
        >
          <Ionicons color={theme.icon} name="pause" size={20} />
          {!compact ? <Text style={styles.controlLabel}>Pause</Text> : null}
        </Pressable>

        <Pressable
          accessibilityLabel={`Stop pronunciation ${item.label}`}
          disabled={!hasStarted}
          onPress={stopPlayback}
          style={({ pressed }) => [
            compact ? styles.iconButton : styles.stopButton,
            !hasStarted && styles.disabledButton,
            pressed && styles.pressed
          ]}
        >
          <Ionicons color={theme.danger} name="stop" size={20} />
          {!compact ? <Text style={styles.stopLabel}>Stop</Text> : null}
        </Pressable>
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

function createStyles(theme) {
  return StyleSheet.create({
  container: {
    alignItems: "flex-start",
    marginRight: 8,
    marginTop: 8
  },
  compactContainer: {
    alignItems: "flex-end",
    flexShrink: 0,
    marginRight: 0,
    marginTop: 0
  },
  originLabel: {
    color: theme.muted,
    fontSize: 12,
    fontWeight: "800",
    marginBottom: 5,
    textTransform: "uppercase"
  },
  wrapper: {
    alignItems: "center",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginRight: 0,
    marginTop: 0
  },
  compactWrapper: {
    flexShrink: 0,
    marginRight: 0,
    marginTop: 0
  },
  controlButton: {
    alignItems: "center",
    backgroundColor: theme.input,
    borderColor: theme.border,
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: 8,
    minHeight: 40,
    minWidth: 84,
    paddingHorizontal: 12
  },
  disabledButton: {
    opacity: 0.42
  },
  iconButton: {
    alignItems: "center",
    backgroundColor: theme.input,
    borderColor: theme.border,
    borderRadius: 8,
    borderWidth: 1,
    height: 42,
    justifyContent: "center",
    width: 42
  },
  error: {
    color: theme.danger,
    fontSize: 12,
    marginTop: 4,
    maxWidth: 180
  },
  controlLabel: {
    color: theme.textSoft,
    flexShrink: 1,
    fontSize: 13
  },
  stopButton: {
    alignItems: "center",
    backgroundColor: theme.dangerSoft,
    borderColor: theme.danger,
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    gap: 6,
    minHeight: 40,
    paddingHorizontal: 10
  },
  stopLabel: {
    color: theme.danger,
    fontSize: 13,
    fontWeight: "700"
  },
  pressed: {
    backgroundColor: theme.pressed
  }
  });
}
