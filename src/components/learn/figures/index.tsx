/** Every figure a lesson can show, by id. `animated` figures get pause and replay controls. */
import type { ComponentType } from 'react';
import * as S from './scenes';
import * as I from './illustrations';

export const FIGURES: Record<string, { C: ComponentType; animated?: boolean }> = {
  // table and rules
  'table-layout': { C: S.TableLayout, animated: true },
  'ball-values': { C: I.BallValues, animated: true },
  'cue-anatomy': { C: I.CueAnatomy },
  rests: { C: I.Rests },
  nap: { C: S.Nap, animated: true },
  'break-off': { C: S.BreakOff, animated: true },
  'red-then-colour': { C: S.RedThenColour, animated: true },
  respot: { C: S.Respot, animated: true },
  'colours-clearance': { C: S.ColoursClearance, animated: true },
  'foul-icons': { C: I.FoulIcons },
  snookered: { C: S.Snookered, animated: true },
  'free-ball': { C: S.FreeBall, animated: true },
  'touching-ball': { C: S.TouchingBall, animated: true },
  racks: { C: I.Racks },
  'shot-clock': { C: I.ShotClock, animated: true },
  'doubles-order': { C: I.DoublesOrder, animated: true },
  // body
  'stance-side': { C: I.StanceSide },
  feet: { C: I.Feet },
  grip: { C: I.Grip },
  bridge: { C: I.Bridge },
  'special-bridges': { C: I.SpecialBridges },
  'dominant-eye': { C: I.DominantEye },
  sighting: { C: I.Sighting },
  pendulum: { C: I.Pendulum, animated: true },
  'straight-cueing': { C: S.StraightCueing, animated: true },
  // potting
  'contact-point': { C: S.ContactPoint, animated: true },
  fractions: { C: I.Fractions },
  pockets: { C: I.Pockets },
  'long-pot': { C: S.LongPot, animated: true },
  plant: { C: S.Plant, animated: true },
  'set-shot': { C: S.SetShot, animated: true },
  'double-shot': { C: S.DoubleShot, animated: true },
  cannon: { C: S.Cannon, animated: true },
  // cue ball
  'cue-ball-map': { C: I.CueBallMap },
  'stun-screw-top': { C: S.StunScrewTop, animated: true },
  'tangent-line': { C: S.TangentLine, animated: true },
  'side-off-cushion': { C: S.SideOffCushion, animated: true },
  'squirt-swerve': { C: S.SquirtSwerve, animated: true },
  // break building and safety
  'right-side-of-ball': { C: S.RightSideOfBall, animated: true },
  'split-pack': { C: S.SplitPack, animated: true },
  'thin-safety': { C: S.ThinSafety, animated: true },
  'lay-snooker': { C: S.LaySnooker, animated: true },
  'escape-mirror': { C: S.EscapeMirror, animated: true },
  // practice
  'line-up': { C: S.LineUp },
  'black-clock': { C: S.BlackClock },
};
