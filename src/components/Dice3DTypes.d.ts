// The package ships no TypeScript types; Dice3DEngine.ts narrows it to what we use.
declare module "@3d-dice/dice-box-threejs" {
  const DiceBox: new (selector: string, config?: Record<string, unknown>) => unknown;
  export default DiceBox;
}
