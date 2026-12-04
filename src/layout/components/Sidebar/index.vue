<template>
  <div :class="{'has-logo':showLogo}">
    <logo v-if="showLogo" :collapse="isCollapse" />
    <el-scrollbar wrap-class="scrollbar-wrapper">
      <el-menu
        :default-active="activeMenu"
        :collapse="isCollapse"
        :background-color="variables.menuBg"
        :text-color="variables.menuText"
        :unique-opened="false"
        :active-text-color="variables.menuActiveText"
        :collapse-transition="false"
        mode="vertical"
      >
        <sidebar-item v-for="route in routes" :key="route.path" :item="route" :base-path="route.path" />
      </el-menu>
    </el-scrollbar>
  </div>
</template>

<script>
import { mapGetters } from 'vuex'
import Logo from './Logo'
import SidebarItem from './SidebarItem'
import variables from '@/styles/variables.scss'
import { hasPermission } from '@/utils/permission-check'

export default {
  components: { SidebarItem, Logo },
  computed: {
    ...mapGetters([
      'sidebar',
      'roles'
    ]),
    routes() {
      return this.filterRoutesByRole(this.$router.options.routes)
    },
    activeMenu() {
      const route = this.$route
      const { meta, path } = route
      // if set path, the sidebar will highlight the path you set
      if (meta.activeMenu) {
        return meta.activeMenu
      }
      return path
    },
    showLogo() {
      return this.$store.state.settings.sidebarLogo
    },
    variables() {
      return variables
    },
    isCollapse() {
      return !this.sidebar.opened
    }
  },
  methods: {
    // Hide any route (and its children) whose meta.roles the current user
    // doesn't satisfy, so e.g. 用户管理 only shows up in the sidebar for admins.
    filterRoutesByRole(routes) {
      const result = []
      routes.forEach(route => {
        if (!hasPermission(this.roles, route.meta && route.meta.roles)) {
          return
        }
        const filtered = { ...route }
        if (route.children) {
          filtered.children = this.filterRoutesByRole(route.children)
        }
        result.push(filtered)
      })
      return result
    }
  }
}
</script>
