import ship from './maps/ship'
import iceRun from './maps/iceRun'
import flagship from './maps/flagship'
import { breakwater, locks, whirlpool, stormFlagship } from './maps/survival'
import bastion from './maps/bastion'
import training from './maps/training'
import paw from './maps/paw'
import center from './maps/center'
import fourTides from './maps/fourTides'
import gunDeck from './maps/gunDeck'
import type { FieldConfig } from '../../../model/Field/types'

const mockFields: Record<string, FieldConfig> = {
  ship,
  iceRun,
  flagship,
  breakwater,
  locks,
  whirlpool,
  stormFlagship,
  bastion,
  training,
  paw,
  center,
  fourTides,
  gunDeck,
}

export default mockFields
