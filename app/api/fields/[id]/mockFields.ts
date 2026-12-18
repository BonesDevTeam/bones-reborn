import ship from './maps/ship'
import paw from './maps/paw'
import center from './maps/center'
import fourTides from './maps/fourTides'
import floodTest from './maps/floodTest'
import type { FieldConfig } from '../../../model/Field/types'

const mockFields: Record<string, FieldConfig> = {
  ship,
  paw,
  center,
  fourTides,
  floodTest,
}

export default mockFields
