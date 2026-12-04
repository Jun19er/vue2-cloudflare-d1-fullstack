<template>
  <div class="app-container">
    <div class="filter-container">
      <el-input
        v-model="listQuery.title"
        placeholder="标题"
        style="width: 200px;"
        class="filter-item"
        clearable
        @keyup.enter.native="handleFilter"
      />
      <el-select
        v-model="listQuery.type"
        placeholder="类型"
        clearable
        class="filter-item"
        style="width: 130px"
      >
        <el-option label="支出" value="expense" />
        <el-option label="收入" value="income" />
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
      <el-table-column label="标题" prop="title" align="center" />
      <el-table-column label="金额" align="center" width="120">
        <template slot-scope="{row}">
          <span :class="row.type === 'income' ? 'amount-income' : 'amount-expense'">
            {{ row.type === 'income' ? '+' : '-' }}{{ Number(row.amount).toFixed(2) }}
          </span>
        </template>
      </el-table-column>
      <el-table-column label="类型" align="center" width="100">
        <template slot-scope="{row}">
          <el-tag :type="row.type === 'income' ? 'success' : 'danger'">
            {{ row.type === 'income' ? '收入' : '支出' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="关联AWS账号" align="center" width="160">
        <template slot-scope="{row}">
          <span v-if="row.aws_account_email">{{ row.aws_account_email }}</span>
          <span v-else-if="row.aws_account_remark">{{ row.aws_account_remark }}</span>
          <span v-else class="text-muted">未绑定</span>
        </template>
      </el-table-column>
      <el-table-column label="备注" prop="remark" align="center" />
      <el-table-column label="创建时间" prop="created_at" align="center" width="180" />
      <el-table-column label="操作" align="center" width="180" class-name="small-padding fixed-width">
        <template slot-scope="{row}">
          <el-button type="primary" size="mini" @click="handleUpdate(row)">
            编辑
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

    <el-dialog :title="dialogStatus === 'create' ? '新增记录' : '编辑记录'" :visible.sync="dialogFormVisible">
      <el-form ref="dataForm" :rules="rules" :model="temp" label-position="left" label-width="100px" style="width: 420px; margin-left:30px;">
        <el-form-item label="标题" prop="title">
          <el-input v-model="temp.title" placeholder="请输入标题" />
        </el-form-item>
        <el-form-item label="金额" prop="amount">
          <el-input-number v-model="temp.amount" :precision="2" :step="10" :min="0" style="width: 100%;" />
        </el-form-item>
        <el-form-item label="类型" prop="type">
          <el-select v-model="temp.type" placeholder="请选择类型" style="width: 100%;">
            <el-option label="支出" value="expense" />
            <el-option label="收入" value="income" />
          </el-select>
        </el-form-item>
        <el-form-item label="关联AWS账号" prop="aws_account_id">
          <el-select
            v-model="temp.aws_account_id"
            placeholder="输入邮箱或备注搜索并选择 AWS 账号"
            filterable
            remote
            :remote-method="searchAwsAccounts"
            :loading="awsAccountSearchLoading"
            style="width: 100%;"
          >
            <el-option
              v-for="item in awsAccountOptions"
              :key="item.id"
              :label="awsAccountOptionLabel(item)"
              :value="item.id"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="备注" prop="remark">
          <el-input v-model="temp.remark" type="textarea" placeholder="请输入备注" />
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
import { getLedgerList, createLedger, updateLedger, deleteLedger } from '@/api/ledger'
import { getAwsAccountList } from '@/api/aws-accounts'

export default {
  name: 'LedgerIndex',
  data() {
    return {
      list: [],
      total: 0,
      listLoading: true,
      listQuery: {
        page: 1,
        limit: 10,
        title: '',
        type: '',
        start_date: '',
        end_date: ''
      },
      createdDateRange: [],
      temp: {
        id: undefined,
        title: '',
        amount: 0,
        type: 'expense',
        remark: '',
        aws_account_id: undefined
      },
      dialogFormVisible: false,
      dialogStatus: 'create',
      awsAccountOptions: [],
      awsAccountSearchLoading: false,
      rules: {
        title: [{ required: true, message: '标题不能为空', trigger: 'blur' }],
        amount: [{ required: true, message: '金额不能为空', trigger: 'blur' }],
        type: [{ required: true, message: '请选择类型', trigger: 'change' }],
        aws_account_id: [{ required: true, message: '请选择关联的 AWS 账号', trigger: 'change' }]
      }
    }
  },
  created() {
    this.getList()
  },
  methods: {
    getList() {
      this.listLoading = true
      getLedgerList(this.listQuery).then(response => {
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
    resetTemp() {
      this.temp = {
        id: undefined,
        title: '',
        amount: 0,
        type: 'expense',
        remark: '',
        aws_account_id: undefined
      }
      this.awsAccountOptions = []
    },
    awsAccountOptionLabel(item) {
      const primary = item.email || item.remark || `#${item.id}`
      const soldText = item.sold === 1 ? '已出售' : '未出售'
      return `#${item.id} ${primary}（${soldText}）`
    },
    searchAwsAccounts(query) {
      this.awsAccountSearchLoading = true
      getAwsAccountList({ q: query || '', page: 1, limit: 20 }).then(response => {
        const data = response.data || {}
        this.awsAccountOptions = data.items || []
        this.awsAccountSearchLoading = false
      }).catch(() => {
        this.awsAccountSearchLoading = false
      })
    },
    handleCreate() {
      this.resetTemp()
      this.dialogStatus = 'create'
      this.dialogFormVisible = true
      // preload a page of options so the dropdown isn't empty before typing
      this.searchAwsAccounts('')
      this.$nextTick(() => {
        this.$refs['dataForm'] && this.$refs['dataForm'].clearValidate()
      })
    },
    createData() {
      this.$refs['dataForm'].validate((valid) => {
        if (!valid) return
        createLedger(this.temp).then(() => {
          this.dialogFormVisible = false
          this.$notify({
            title: '成功',
            message: '创建成功',
            type: 'success',
            duration: 2000
          })
          this.getList()
        })
      })
    },
    handleUpdate(row) {
      this.temp = Object.assign({}, row)
      this.dialogStatus = 'update'
      this.dialogFormVisible = true
      // make sure the currently-bound AWS account shows up as a selectable
      // option even before the user types anything to search
      this.awsAccountOptions = row.aws_account_id
        ? [{
          id: row.aws_account_id,
          email: row.aws_account_email,
          remark: row.aws_account_remark,
          sold: undefined
        }]
        : []
      this.$nextTick(() => {
        this.$refs['dataForm'] && this.$refs['dataForm'].clearValidate()
      })
    },
    updateData() {
      this.$refs['dataForm'].validate((valid) => {
        if (!valid) return
        updateLedger(this.temp).then(() => {
          this.dialogFormVisible = false
          this.$notify({
            title: '成功',
            message: '更新成功',
            type: 'success',
            duration: 2000
          })
          this.getList()
        })
      })
    },
    handleDelete(row) {
      this.$confirm('确认删除该记录吗？', '提示', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }).then(() => {
        return deleteLedger(row.id)
      }).then((result) => {
        if (result) {
          this.$notify({
            title: '成功',
            message: '删除成功',
            type: 'success',
            duration: 2000
          })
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
.amount-income {
  color: #67c23a;
  font-weight: bold;
}
.amount-expense {
  color: #f56c6c;
  font-weight: bold;
}
.text-muted {
  color: #c0c4cc;
}
</style>
