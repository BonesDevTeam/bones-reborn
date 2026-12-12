import StaticInstaller from '../StaticInstaller/StaticInstaller'

export default class Matches extends StaticInstaller {
  readonly type = 'matches'
  readonly staticType = 'fire'
  readonly staticName = 'fire'
  readonly placementOffsets = [
    { x: 0, y: -1 }, { x: 1, y: 0 },
    { x: 0, y: 1 }, { x: -1, y: 0 },
  ]
}
