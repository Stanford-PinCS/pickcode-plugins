import { plugin } from "../../common/plugin";
import Component from "./Component";
import State from "./state";

/**
 * Wiring only. Every plugin's Plugin.tsx is these four lines with different
 * imports. If you need to add anything here, it belongs in state.ts (logic)
 * or Component.tsx (presentation).
 */
export default plugin(Component, State);
