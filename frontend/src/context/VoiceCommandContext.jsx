import React, { createContext, useContext, useRef, useCallback, useState } from 'react';

/**
 * VoiceCommandContext — global registry for page-specific voice commands
 * and shared state for the Voice Control menu panel.
 */

const VoiceCommandContext = createContext(null);

export function VoiceCommandProvider({ children }) {
  // Map of id → commands array; id is just a counter
  const pageCommandsRef = useRef(new Map());
  const counterRef = useRef(0);
  const [panelOpen, setPanelOpen] = useState(false);

  const togglePanel = useCallback(() => {
    setPanelOpen((prev) => !prev);
  }, []);

  const registerCommands = useCallback((commands) => {
    const id = ++counterRef.current;
    pageCommandsRef.current.set(id, commands);
    return id;
  }, []);

  const unregisterCommands = useCallback((id) => {
    pageCommandsRef.current.delete(id);
  }, []);

  const getPageCommands = useCallback(() => {
    // Flatten all registered command arrays
    const all = [];
    for (const cmds of pageCommandsRef.current.values()) {
      all.push(...cmds);
    }
    return all;
  }, []);

  return (
    <VoiceCommandContext.Provider
      value={{ registerCommands, unregisterCommands, getPageCommands, panelOpen, setPanelOpen, togglePanel }}
    >
      {children}
    </VoiceCommandContext.Provider>
  );
}

export function useVoiceCommandRegistry() {
  return useContext(VoiceCommandContext);
}

/**
 * useVoiceCommands — hook for pages to register voice commands.
 *
 * commands: Array of { patterns: string[], handler: fn, description?: string }
 *
 * Example:
 *   useVoiceCommands([
 *     { patterns: ['boys', 'boys hostel'], handler: () => setGender('boys'), description: 'Filter: Boys hostel' },
 *   ]);
 */
export function useVoiceCommands(commands) {
  const ctx = useContext(VoiceCommandContext);
  const idRef = React.useRef(null);
  const commandsRef = React.useRef(commands);
  commandsRef.current = commands;

  React.useEffect(() => {
    if (!ctx) return;
    // Register with latest commands
    idRef.current = ctx.registerCommands(commandsRef.current);
    return () => {
      if (idRef.current != null) ctx.unregisterCommands(idRef.current);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Update commands in registry when they change (e.g., state changes)
  React.useEffect(() => {
    if (!ctx || idRef.current == null) return;
    ctx.unregisterCommands(idRef.current);
    idRef.current = ctx.registerCommands(commands);
  }, [commands, ctx]);
}
