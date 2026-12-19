import ship from './maps/ship'
import paw from './maps/paw'
import center from './maps/center'
import fourTides from './maps/fourTides'
import gunDeck from './maps/gunDeck'
import type { FieldConfig } from '../../../model/Field/types'

const mockFields: Record<string, FieldConfig> = {
  ship,
  paw,
  center,
  fourTides,
  gunDeck,
}

export default mockFields
