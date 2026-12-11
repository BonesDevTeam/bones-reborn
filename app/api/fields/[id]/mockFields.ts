import ship from './maps/ship'
import paw from './maps/paw'
import center from './maps/center'
import type { FieldConfig } from '../../../model/Field/types'

const mockFields: Record<string, FieldConfig> = {
  ship,
  paw,
  center,
}

export default mockFields
