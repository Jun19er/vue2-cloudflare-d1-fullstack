<template>
  <div class="app-container">
    <div class="filter-container">
      <el-input
        v-model="listQuery.email"
        placeholder="邮箱"
        style="width: 200px;"
        class="filter-item"
        clearable
        @keyup.enter.native="handleFilter"
      />
      <el-input
        v-model="listQuery.remark"
        placeholder="备注"
        style="width: 200px;"
        class="filter-item"
        clearable
        @keyup.enter.native="handleFilter"
      />
      <el-select
        v-model="listQuery.sold"
        placeholder="出售状态"
        clearable
        class="filter-item"
        style="width: 130px"
      >
        <el-option label="未出售" :value="0" />
        <el-option label="已出售" :value="1" />
      </el-select>
      <el-date-picker
        v-model="createdDateRange"
        type="daterange"
        range-separator="至"
        start-placeholder="创建时间起"
        end-placeholder="创建时间止"
        value-format="yyyy-MM-dd"
        class="filter-item"
        style="width: 260px"
      />
      <el-button class="filter-item" type="primary" icon="el-icon-search" @click="handleFilter">
        搜索
      </el-button>
      <el-button class="filter-item" style="margin-left: 10px;" type="primary" icon="el-icon-plus" @click="handleCreate">
        新增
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
      <el-table-column label="AWS账号邮箱" prop="email" align="center" />
      <el-table-column label="备注" prop="remark" align="center" />
      <el-table-column label="申请时间" prop="apply_time" align="center" width="150" />
      <el-table-column label="出售状态" align="center" width="110">
        <template slot-scope="{row}">
          <el-tag :type="row.sold === 1 ? 'danger' : 'success'">
            {{ row.sold === 1 ? '已出售' : '未出售' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="创建人" prop="created_by" align="center" width="120" />
      <el-table-column label="创建时间" prop="created_at" align="center" width="180" />
      <el-table-column label="操作" align="center" width="260" class-name="small-padding fixed-width">
        <template slot-scope="{row}">
          <el-button type="primary" size="mini" @click="handleUpdate(row)">
            编辑
          </el-button>
          <el-button
            :type="row.sold === 1 ? 'success' : 'warning'"
            size="mini"
            @click="handleToggleSold(row)"
          >
            {{ row.sold === 1 ? '标记未出售' : '标记已出售' }}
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

    <el-dialog :title="dialogStatus === 'create' ? '新增 AWS 账号' : '编辑 AWS 账号'" :visible.sync="dialogFormVisible">
      <el-form ref="dataForm" :rules="rules" :model="temp" label-position="left" label-width="110px" style="width: 420px; margin-left:30px;">
        <el-form-item label="AWS账号邮箱" prop="email">
          <el-input v-model="temp.email" placeholder="请输入 AWS 账号邮箱" />
        </el-form-item>
        <el-form-item label="备注" prop="remark">
          <el-input v-model="temp.remark" type="textarea" placeholder="请输入备注（选填）" />
        </el-form-item>
        <el-form-item label="申请时间" prop="apply_time">
          <el-date-picker
            v-model="temp.apply_time"
            type="date"
            value-format="yyyy-MM-dd"
            placeholder="请选择申请时间"
            style="width: 100%;"
          />
        </el-form-item>
        <el-form-item label="是否已出售" prop="sold">
          <el-switch v-model="temp.soldBool" active-text="已出售" inactive-text="未出售" />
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
import { getAwsAccountList, createAwsAccount, updateAwsAccount, deleteAwsAccount, setAwsAccountSold } from '@/api/aws-accounts'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default {
  name: 'AwsAccountsIndex',
  data() {
    return {
      list: [],
      total: 0,
      listLoading: true,
      listQuery: {
        page: 1,
        limit: 10,
        remark: '',
        email: '',
        sold: '',
        start_date: '',
        end_date: ''
      },
      createdDateRange: [],
      temp: this.defaultTemp(),
      dialogFormVisible: false,
      dialogStatus: 'create',
      rules: {
        email: [
          { required: true, message: '邮箱不能为空', trigger: 'blur' },
          { validator: (rule, value, callback) => {
            if (value && !EMAIL_REGEX.test(value)) {
              callback(new Error('请输入正确的邮箱格式'))
            } else {
              callback()
            }
          }, trigger: 'blur' }
        ],
        apply_time: [{ required: true, message: '申请时间不能为空', trigger: 'change' }]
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
        remark: '',
        email: '',
        apply_time: '',
        soldBool: false
      }
    },
    getList() {
      this.listLoading = true
      getAwsAccountList(this.listQuery).then(response => {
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
      this.listQuery.start_date = (this.createdDateRange && this.createdDateRange[0]) || ''
      this.listQuery.end_date = (this.createdDateRange && this.createdDateRange[1]) || ''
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
        createAwsAccount({
          remark: this.temp.remark,
          email: this.temp.email,
          apply_time: this.temp.apply_time,
          sold: this.temp.soldBool ? 1 : 0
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
        remark: row.remark,
        email: row.email,
        apply_time: row.apply_time,
        soldBool: row.sold === 1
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
        updateAwsAccount({
          id: this.temp.id,
          remark: this.temp.remark,
          email: this.temp.email,
          apply_time: this.temp.apply_time,
          sold: this.temp.soldBool ? 1 : 0
        }).then(() => {
          this.dialogFormVisible = false
          this.$notify({ title: '成功', message: '更新成功', type: 'success', duration: 2000 })
          this.getList()
        })
      })
    },
    handleToggleSold(row) {
      const nextSold = row.sold === 1 ? 0 : 1
      const actionText = nextSold === 1 ? '标记为已出售' : '标记为未出售'
      this.$confirm(`确认将该账号${actionText}吗？`, '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }).then(() => {
        return setAwsAccountSold(row, nextSold)
      }).then((result) => {
        if (result) {
          this.$notify({ title: '成功', message: '状态已更新', type: 'success', duration: 2000 })
          this.getList()
        }
      }).catch((err) => {
        if (err !== 'cancel' && err !== false) {
          console.error(err)
        }
      })
    },
    handleDelete(row) {
      this.$confirm('确认删除该记录吗？此操作不可恢复。', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }).then(() => {
        return deleteAwsAccount(row.id)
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
