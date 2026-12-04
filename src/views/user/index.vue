<template>
  <div class="app-container">
    <div class="filter-container">
      <el-input
        v-model="listQuery.username"
        placeholder="用户名"
        style="width: 200px;"
        class="filter-item"
        clearable
        @keyup.enter.native="handleFilter"
      />
      <el-select
        v-model="listQuery.status"
        placeholder="状态xxx "
        clearable
        class="filter-item"
        style="width: 130px"
      >
        <el-option label="启用" :value="1" />
        <el-option label="禁用" :value="0" />
      </el-select>
      <el-button class="filter-item" type="primary" icon="el-icon-search" @click="handleFilter">
        搜索
      </el-button>
      <el-button class="filter-item" style="margin-left: 10px;" type="primary" icon="el-icon-plus" @click="handleCreate">
        新增用户
      </el-button>
    </div>

    <el-table
      v-loading="listLoading"
      :data="list"
      border
      fit
      highlight-current-row
      style="width: 100%;"
    >
      <el-table-column label="ID" prop="id" align="center" width="80" />
      <el-table-column label="用户名" prop="username" align="center" />
      <el-table-column label="姓名" prop="name" align="center" />
      <el-table-column label="角色" align="center" width="160">
        <template slot-scope="{row}">
          <el-tag v-for="r in (row.roles || '').split(',')" :key="r" style="margin: 0 2px;">
            {{ r }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="状态" align="center" width="100">
        <template slot-scope="{row}">
          <el-tag :type="row.status === 1 ? 'success' : 'info'">
            {{ row.status === 1 ? '启用' : '禁用' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="创建时间" prop="created_at" align="center" width="180" />
      <el-table-column label="操作" align="center" width="260" class-name="small-padding fixed-width">
        <template slot-scope="{row}">
          <el-button type="primary" size="mini" @click="handleUpdate(row)">
            编辑
          </el-button>
          <el-button
            :type="row.status === 1 ? 'warning' : 'success'"
            size="mini"
            @click="handleToggleStatus(row)"
          >
            {{ row.status === 1 ? '禁用' : '启用' }}
          </el-button>
          <el-button type="danger" size="mini" @click="handleDelete(row)">
            删除
          </el-button>
        </template>
      </el-table-column>
    </el-table>

    <div class="pagination-container">
      <el-pagination
        :current-page="listQuery.page"
        :page-size="listQuery.limit"
        :total="total"
        background
        layout="total, prev, pager, next, jumper"
        @current-change="handlePageChange"
      />
    </div>

    <el-dialog :title="dialogStatus === 'create' ? '新增用户' : '编辑用户'" :visible.sync="dialogFormVisible">
      <el-form ref="dataForm" :rules="rules" :model="temp" label-position="left" label-width="90px" style="width: 420px; margin-left:30px;">
        <el-form-item label="用户名" prop="username">
          <el-input v-model="temp.username" :disabled="dialogStatus === 'update'" placeholder="请输入用户名" />
        </el-form-item>
        <el-form-item label="姓名" prop="name">
          <el-input v-model="temp.name" placeholder="请输入姓名" />
        </el-form-item>
        <el-form-item :label="dialogStatus === 'create' ? '密码' : '新密码'" prop="password">
          <el-input
            v-model="temp.password"
            type="password"
            show-password
            :placeholder="dialogStatus === 'create' ? '请输入密码' : '留空则不修改密码'"
          />
        </el-form-item>
        <el-form-item label="角色" prop="roles">
          <el-select v-model="temp.rolesArr" multiple placeholder="请选择角色" style="width: 100%;">
            <el-option label="admin" value="admin" />
            <el-option label="editor" value="editor" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态" prop="status">
          <el-switch v-model="temp.statusBool" active-text="启用" inactive-text="禁用" />
        </el-form-item>
      </el-form>
      <div slot="footer" class="dialog-footer">
        <el-button @click="dialogFormVisible = false">
          取消
        </el-button>
        <el-button type="primary" @click="dialogStatus === 'create' ? createData() : updateData()">
          确认
        </el-button>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import { getUserList, createUser, updateUser, deleteUser, setUserStatus } from '@/api/user'

export default {
  name: 'UserIndex',
  data() {
    return {
      list: [],
      total: 0,
      listLoading: true,
      listQuery: {
        page: 1,
        limit: 10,
        username: '',
        status: ''
      },
      temp: this.defaultTemp(),
      dialogFormVisible: false,
      dialogStatus: 'create',
      rules: {
        username: [{ required: true, message: '用户名不能为空', trigger: 'blur' }],
        password: [{
          validator: (rule, value, callback) => {
            if (this.dialogStatus === 'create' && !value) {
              callback(new Error('创建用户时密码不能为空'))
            } else if (value && value.length < 6) {
              callback(new Error('密码长度不能少于 6 位'))
            } else {
              callback()
            }
          },
          trigger: 'blur'
        }]
      }
    }
  },
  created() {
    this.getList()
  },
  methods: {
    defaultTemp() {
      return {
        id: undefined,
        username: '',
        name: '',
        password: '',
        rolesArr: ['editor'],
        statusBool: true
      }
    },
    getList() {
      this.listLoading = true
      getUserList(this.listQuery).then(response => {
        const data = response.data || {}
        this.list = data.items || []
        this.total = data.total || 0
        this.listLoading = false
      }).catch(() => {
        this.listLoading = false
      })
    },
    handleFilter() {
      this.listQuery.page = 1
      this.getList()
    },
    handlePageChange(page) {
      this.listQuery.page = page
      this.getList()
    },
    handleCreate() {
      this.temp = this.defaultTemp()
      this.dialogStatus = 'create'
      this.dialogFormVisible = true
      this.$nextTick(() => {
        this.$refs['dataForm'] && this.$refs['dataForm'].clearValidate()
      })
    },
    createData() {
      this.$refs['dataForm'].validate((valid) => {
        if (!valid) return
        createUser({
          username: this.temp.username,
          name: this.temp.name,
          password: this.temp.password,
          roles: this.temp.rolesArr.join(','),
          status: this.temp.statusBool ? 1 : 0
        }).then(() => {
          this.dialogFormVisible = false
          this.$notify({ title: '成功', message: '创建成功', type: 'success', duration: 2000 })
          this.getList()
        })
      })
    },
    handleUpdate(row) {
      this.temp = {
        id: row.id,
        username: row.username,
        name: row.name,
        password: '',
        rolesArr: (row.roles || '').split(',').filter(Boolean),
        statusBool: row.status === 1
      }
      this.dialogStatus = 'update'
      this.dialogFormVisible = true
      this.$nextTick(() => {
        this.$refs['dataForm'] && this.$refs['dataForm'].clearValidate()
      })
    },
    updateData() {
      this.$refs['dataForm'].validate((valid) => {
        if (!valid) return
        const payload = {
          id: this.temp.id,
          name: this.temp.name,
          roles: this.temp.rolesArr.join(','),
          status: this.temp.statusBool ? 1 : 0
        }
        if (this.temp.password) {
          payload.password = this.temp.password
        }
        updateUser(payload).then(() => {
          this.dialogFormVisible = false
          this.$notify({ title: '成功', message: '更新成功', type: 'success', duration: 2000 })
          this.getList()
        })
      })
    },
    handleToggleStatus(row) {
      const nextStatus = row.status === 1 ? 0 : 1
      const actionText = nextStatus === 1 ? '启用' : '禁用'
      this.$confirm(`确认${actionText}用户 "${row.username}" 吗？`, '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }).then(() => {
        return setUserStatus(row.id, nextStatus)
      }).then((result) => {
        if (result) {
          this.$notify({ title: '成功', message: `${actionText}成功`, type: 'success', duration: 2000 })
          this.getList()
        }
      }).catch((err) => {
        if (err !== 'cancel' && err !== false) {
          console.error(err)
        }
      })
    },
    handleDelete(row) {
      this.$confirm(`确认删除用户 "${row.username}" 吗？此操作不可恢复。`, '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }).then(() => {
        return deleteUser(row.id)
      }).then((result) => {
        if (result) {
          this.$notify({ title: '成功', message: '删除成功', type: 'success', duration: 2000 })
          this.getList()
        }
      }).catch((err) => {
        if (err !== 'cancel' && err !== false) {
          console.error(err)
        }
      })
    }
  }
}
</script>

<style scoped>
.filter-container .filter-item {
  margin-right: 10px;
}
.pagination-container {
  margin-top: 20px;
  text-align: right;
}
</style>
