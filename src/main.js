import Vue from 'vue'

import 'normalize.css/normalize.css' // A modern alternative to CSS resets

import ElementUI from 'element-ui'
import 'element-ui/lib/theme-chalk/index.css'
import locale from 'element-ui/lib/locale/lang/en' // lang i18n

import '@/styles/index.scss' // global css

import App from './App'
import store from './store'
import router from './router'

import '@/icons' // icon
import '@/permission' // permission control

// IMPORTANT: this project's backend is real (Cloudflare Pages Functions +
// D1 - see /functions/api/*.js), not mock data. The vue-admin-template
// starter ships a line here that enables MockJS client-side XHR
// interception in production by default - that silently intercepted every
// request (including login) in the browser and never hit the real D1
// backend, which is why login appeared to accept any password. Do not
// re-add it.

// set ElementUI lang to EN
Vue.use(ElementUI, { locale })
// 如果想要中文版 element-ui，按如下方式声明
// Vue.use(ElementUI)

Vue.config.productionTip = false

new Vue({
  el: '#app',
  router,
  store,
  render: h => h(App)
})
