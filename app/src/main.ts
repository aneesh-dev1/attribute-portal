import { createApp } from 'vue'
import { Quasar } from 'quasar'
import 'quasar/dist/quasar.css'
import './theme/tokens.css'
import './theme/components.css'
import './app.css'
import App from './App.vue'

createApp(App).use(Quasar, { config: { brand: { primary: '#007b99', secondary: '#193a50', accent: '#fcd800', positive: '#2b8b65', negative: '#ce6256', warning: '#e9ba37' } } }).mount('#app')
