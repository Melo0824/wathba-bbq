window.BBQ_COPY = {
  meta: {
    pageTitle: 'Al Wathba Lake 家庭烧烤 · 认领清单',
    title: 'Al Wathba 湖畔家庭烧烤',
    subtitle: '周六日落与围炉 · 4 家一起出发',
    shortTitle: 'Al Wathba 烧烤',
    date: '2026-12-12（周六）',
    time: '15:00 – 20:30',
    dateTime: '2026-12-12（周六）15:00–20:30',
    location: 'Al Wathba Lake Camp · Abu Dhabi',
    headcount: '4 个家庭 · 约 8–9 位大人 · 4–5 位小朋友',
    footerNote: '免登录实时同步 · 链接内成员均可编辑'
  },

  tabs: {
    overview: '首页',
    purchase: '采购清单',
    gear: '公共装备',
    self: '各家自带',
    families: '家庭',
    aa: 'AA结算',
    schedule: '日程',
    short: {
      overview: '首页',
      purchase: '采购',
      gear: '装备',
      self: '自带',
      families: '家庭',
      aa: 'AA',
      schedule: '日程'
    }
  },

  buttons: {
    claim: '认领',
    unclaim: '取消认领',
    myFamilyDo: '我家来',
    done: '完成',
    markedDone: '已备好',
    undoDone: '取消完成',
    addItem: '新增条目',
    addCategory: '新增分类',
    addFamily: '新增家庭',
    addExpense: '记一笔',
    uploadAvatar: '上传头像',
    pickAvatar: '选一个可爱头像',
    save: '保存',
    cancel: '取消',
    confirm: '确认',
    delete: '删除',
    edit: '编辑',
    undo: '撤销',
    copyMyList: '复制我家清单',
    switchFamily: '切换家庭',
    takeover: '改由我家接手',
    browseFirst: '先逛逛，稍后选',
    close: '关闭',
    viewAll: '查看全部',
    resetFilter: '查看全部条目'
  },

  picker: {
    title: '欢迎！先选一下「我是哪家」',
    subtitle: '选好后点一下就能认领食材或装备，随时可以在顶部切换。',
    switchTitle: '切换当前家庭视角',
    switchSubtitle: '所有认领与「各家自带」打勾都会记在所选家庭名下。',
    guestLabel: '未选家庭',
    currentPrefix: '我是：',
    promptBeforeClaim: '先告诉我你是哪一家，就能一键认领啦~',
    familyMeta: '{adults} 大 {kids} 小'
  },

  status: {
    unclaimed: '未认领',
    mine: '我家',
    others: '别家',
    claimedBy: '{family}',
    done: '已备好',
    pending: '待准备',
    live: '实时同步中',
    connecting: '连接中...',
    offline: '离线状态 · 网络恢复后将自动同步'
  },

  filters: {
    all: '全部',
    unclaimed: '未认领',
    mine: '我家认领',
    pending: '未完成'
  },

  progress: {
    claimed: '已认领 {n}/{total} 项',
    done: '已备好 {n}/{total} 项',
    unclaimedCount: '还剩 {n} 项待认领',
    claimedAndDone: '已认领 {n}/{total} · 已备好 {done}/{total}',
    selfReady: '我家已备 {n}/{total} 项',
    selfFamilyCount: '{n}/{total} 家已备好',
    mySummary: '我家共认领 {n} 项 · 已备好 {done}/{n}',
    allClaimed: '全部认领完啦 🎉',
    allDone: '全部准备就绪 ✨'
  },

  overview: {
    heroBadge: '🏜️ 沙漠湖畔 BBQ',
    overallTitle: '总进度一览',
    myTasksTitle: '我家任务清单',
    myTasksHint: '买齐或装车后点一下打勾，其他家庭实时可见',
    familyCardsTitle: '各家认领进度',
    quickNavTitle: '快速入口',
    remindersTitle: '特别提醒'
  },

  sections: {
    purchase: {
      title: '采购清单',
      subtitle: '食材与饮品按组认领，避免买重，买好后记得打勾哦'
    },
    gear: {
      title: '公共装备',
      subtitle: '炉具、桌椅、照明与电源等公共装备，四家共同认领，优先使用已有装备'
    },
    self: {
      title: '各家自带',
      subtitle: '每家各自要带的随身用品，自己准备好就可以点「完成」'
    }
  },

  families: {
    title: '参与家庭',
    subtitle: '可随时修改家名、调整大人/小孩人数（影响 AA 分摊）或换可爱头像',
    defaultNames: ['第一家', '第二家', '第三家', '第四家'],
    form: {
      addTitle: '新增家庭',
      editTitle: '编辑家庭信息',
      nameLabel: '家庭名称',
      namePlaceholder: '例如：林爸爸家 / 小橙子家',
      adultsLabel: '大人人数（参与 AA）',
      kidsLabel: '小孩人数（不计 AA）',
      avatarLabel: '家庭头像',
      avatarHint: '支持选预置萌宠头像，或上传本地照片（自动压缩）',
      colorLabel: '专属徽章色'
    },
    validation: {
      nameRequired: '请先填写家庭名称',
      adultsMin: '大人人数至少为 1'
    }
  },

  aa: {
    title: 'AA 费用结算',
    explanation: '按各家实际「大人人数」平摊全部垫付费用（小朋友不计入 AA 份数）。大家录入各自买单金额后，系统自动算出每家应收/应付及最简转账方案。',
    summary: {
      totalSpent: '总垫付金额',
      totalAdults: '参与平摊大人数',
      perAdult: '人均（每位大人）',
      currency: 'AED',
      familyShouldPay: '应分摊 {amount} AED',
      familyPaid: '已垫付 {amount} AED',
      netReceive: '应收回 +{amount} AED',
      netPay: '需补交 {amount} AED',
      netSettled: '已结平'
    },
    transfersTitle: '结清转账建议',
    transfersSubtitle: '按以下方式转账即可全部结清：',
    transferLine: '{from} 转给 {to}',
    transferAmount: '{amount} AED',
    allSettled: '大家垫付正好扯平，无需互相转账啦 🎉',
    expensesTitle: '垫付明细',
    form: {
      addTitle: '新增垫付记录',
      editTitle: '编辑垫付记录',
      familyLabel: '垫付家庭',
      amountLabel: '金额（AED）',
      amountPlaceholder: '例如：185.50',
      noteLabel: '采购内容 / 备注',
      notePlaceholder: '例如：肉类腌料、炭火、水果饮品'
    },
    validation: {
      familyRequired: '请选择垫付家庭',
      amountInvalid: '请输入大于 0 的有效金额'
    }
  },

  schedule: {
    title: '活动日程安排',
    subtitle: '2026-12-12（周六）15:00–20:30 · Al Wathba Lake Camp',
    items: [
      {
        time: '15:00 – 16:00',
        title: '湖畔集合 · 扎营与热身',
        desc: '选好风小平整湖景位，搭天幕、摆桌椅；孩子们先骑自行车或玩沙，家长轮流看护。'
      },
      {
        time: '16:00 – 17:00',
        title: '下午茶 & 沙漠咖啡时光',
        desc: '备好热水冲咖啡泡茶，配点心水果；确认现场卡式炉使用规定。'
      },
      {
        time: '17:00 – 17:45',
        title: '金色日落 · 生炭备烤',
        desc: '湖边拍日落与火烈鸟风光，同时生起炭火、整理腌制好的串串和食材。'
      },
      {
        time: '17:45 – 19:30',
        title: '湖畔烧烤晚餐',
        desc: '主食、肉类、海鲜、蔬菜轮番上阵，热茶与冰饮随时补给。'
      },
      {
        time: '19:30 – 20:30',
        title: '围炉夜话 · 灭炭收尾',
        desc: '注意防风保暖和营地照明；离开前务必彻底熄灭木炭并带走全部垃圾。'
      }
    ]
  },

  reminders: [
    '食材提前洗净、切好、腌制及冷藏，柚子提前剥好',
    '孩子们尽量带上自行车，家长轮流陪同',
    '下午茶和咖啡是重要组成部分，提前准备一壶热水，现场卡式炉使用规定仍需确认',
    '晚上注意保暖、防风及照明，不安排钓鱼或游泳',
    '离开前彻底熄灭木炭，带走全部垃圾'
  ],

  forms: {
    addItemTitle: '新增条目',
    editItemTitle: '编辑条目',
    itemNameLabel: '物品名称',
    itemNamePlaceholder: '例如：羊排 / 折叠椅',
    itemQtyLabel: '数量 / 规格',
    itemQtyPlaceholder: '例如：2 kg / 2 把（选填）',
    itemNoteLabel: '备注说明',
    itemNotePlaceholder: '例如：提前腌好 / 带防风罩（选填）',
    categoryLabel: '所属分类',
    claimFamilyLabel: '认领家庭（选填）',
    addCategoryTitle: '新增分类',
    editCategoryTitle: '重命名分类',
    categoryNameLabel: '分类名称',
    categoryNamePlaceholder: '例如：水果零食 / 摄影照明',
    validation: {
      itemNameRequired: '请输入物品名称',
      categoryNameRequired: '请输入分类名称'
    }
  },

  confirmations: {
    deleteItem: '确定删除「{name}」吗？',
    deleteCategory: '确定删除分类「{name}」及其下的全部条目吗？此操作无法撤销。',
    deleteFamily: '确定删除「{name}」吗？该家已认领的条目会变回「未认领」，相关垫付记录也会一并清除。',
    deleteExpense: '确定删除这笔 {amount} AED 的垫付记录吗？',
    unclaimItem: '要取消认领「{name}」并放回公共池吗？',
    takeoverItem: '「{name}」目前由「{family}」认领，确定改由我家接手吗？'
  },

  toasts: {
    claimed: '已认领「{item}」',
    unclaimed: '已取消认领「{item}」',
    done: '「{item}」已标为备好 ✓',
    undone: '已取消「{item}」的完成标记',
    selfDone: '已记录我家备好「{item}」',
    selfUndone: '已取消我家「{item}」标记',
    saved: '保存成功',
    deleted: '已删除「{name}」',
    copied: '已复制我家清单！去微信/WhatsApp 粘贴看看吧',
    copyFailed: '当前浏览器不支持一键复制，请手动长按下方文本复制',
    avatarUploaded: '头像已更新',
    avatarTooLarge: '图片处理后仍超过限制，请换张小一点的图片或用萌宠头像',
    someoneElseClaimed: '提示：「{item}」刚刚被{family}认领了',
    someoneElseUpdated: '清单有新动态，已自动同步',
    offline: '当前网络断开，操作暂无法保存，请检查网络',
    reconnected: '网络已恢复，已同步最新清单',
    error: '操作失败：{reason}'
  },

  emptyStates: {
    noItems: {
      emoji: '🧺',
      title: '这一栏还没有条目',
      desc: '点下方按钮加上需要大家准备的东西吧。'
    },
    noUnclaimed: {
      emoji: '🎉',
      title: '太棒了！全都认领完毕',
      desc: '目前没有待认领项，去看看大家的准备进度吧。'
    },
    noMyItems: {
      emoji: '🏜️',
      title: '我家还没认领任务呢',
      desc: '去「采购清单」或「公共装备」挑几样顺手带上的吧~'
    },
    noExpenses: {
      emoji: '🧾',
      title: '还没有垫付记录',
      desc: '采买完结账后顺手记一笔，系统会自动算好 AA。'
    },
    noFamilies: {
      emoji: '⛺',
      title: '还没有家庭信息',
      desc: '先添加参与这次湖畔烧烤的家庭吧。'
    },
    noSearchMatch: {
      emoji: '🔍',
      title: '没有找到匹配的条目',
      desc: '换个筛选条件试试吧。'
    }
  },

  copyTemplate: {
    header: '🏜️ Al Wathba Lake 家庭烧烤 · {family}待办清单\n📅 2026-12-12（周六）15:00–20:30\n📍 Al Wathba Lake Camp\n\n{items}\n\n💡 温馨提示：食材提前洗切腌制冷藏，记得带保温热水与防风衣物哦~',
    sectionPurchase: '【采购清单】',
    sectionGear: '【公共装备】',
    sectionSelf: '【各家自带】',
    itemLine: '{check} {name}{qty}{note}',
    emptyItems: '（暂未认领条目，快去网站挑几项吧~）'
  }
};
