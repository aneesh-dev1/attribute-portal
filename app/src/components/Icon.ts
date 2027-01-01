import { h, type FunctionalComponent } from 'vue'
import sprite from '../theme/assets/lucide-sprite.svg?url'
export const symbol = (name: string) => `svguse:${sprite}#${name}`
const Icon: FunctionalComponent<{ name: string }> = ({ name }) => h('svg', { class: 'lucide', 'aria-hidden': 'true' }, h('use', { href: `${sprite}#${name}` }))
Icon.props = ['name']
export default Icon
