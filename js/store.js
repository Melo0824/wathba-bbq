// Tested UMD: https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/dist/umd/supabase.js
(function () {
  'use strict';

  const labels = { families: '家庭', categories: '分类', items: '物品', expenses: '支出', settings: '活动设置' };
  const orderBy = { families: 'sort', categories: 'sort', items: 'sort', expenses: 'created_at', settings: 'key' };

  async function request(action, query) {
    try {
      const { data, error } = await query();
      if (error) throw error;
      return data;
    } catch (error) {
      throw new Error(action + '失败：' + (error?.message || '请检查网络后重试'));
    }
  }

  function create(config) {
    let client;
    try {
      client = window.supabase.createClient(config.url, config.anonKey, {
        auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
      });
    } catch (error) {
      throw new Error('数据库初始化失败，请检查连接配置和脚本加载情况：' + error.message);
    }

    const listeners = new Set();
    const statusListeners = new Set();
    let channel = null;
    let channelNumber = 0;
    let status = 'connecting';

    function setStatus(next) {
      if (next === status) return;
      status = next;
      statusListeners.forEach(fn => fn(next));
    }

    function startChannel() {
      if (channel) return;
      const active = client.channel('bbq-updates-' + ++channelNumber);
      channel = active;
      setStatus('connecting');
      for (const table of Object.keys(labels)) {
        active.on('postgres_changes', { event: '*', schema: 'public', table }, payload => {
          if (active !== channel) return;
          const { eventType: type, new: row, old } = payload;
          listeners.forEach(fn => fn({ table, type, row, old }));
        });
      }
      active.subscribe(state => {
        if (active !== channel) return;
        setStatus(state === 'SUBSCRIBED' ? 'live' : 'offline');
      });
    }

    function crud(table) {
      const label = labels[table];
      return {
        add: obj => request('新增' + label, () => client.from(table).insert(obj).select().single()),
        update: (id, patch) => request('更新' + label, () => client.from(table).update(patch).eq('id', id).select().single()),
        remove: id => request('删除' + label, () => client.from(table).delete().eq('id', id).select().single())
      };
    }

    const items = crud('items');
    // expected: the owner the user saw (null = unclaimed). undefined = unconditional.
    // Resolves to the updated row, or null when someone else changed the owner first.
    items.claim = async (id, familyId, expected) => {
      const patch = familyId ? { family_id: familyId } : { family_id: null, done: false };
      const rows = await request('认领物品', () => {
        let q = client.from('items').update(patch).eq('id', id);
        if (expected !== undefined) q = expected ? q.eq('family_id', expected) : q.is('family_id', null);
        return q.select();
      });
      return rows && rows[0] ? rows[0] : null;
    };
    items.toggleSelf = async (id, familyId) => {
      const row = await request('更新家庭准备状态', () => client.rpc('bbq_toggle_self', {
        item_id: id, target_family: familyId
      }).single());
      if (!row?.id) throw new Error('物品或家庭不存在，请刷新清单');
      return row;
    };

    return {
      async load() {
        const entries = await Promise.all(Object.keys(labels).map(async table => {
          const data = await request('读取' + labels[table], () => {
            const query = client.from(table).select('*').order(orderBy[table]);
            return table === 'settings' ? query : query.order('id');
          });
          return [table, data];
        }));
        return Object.fromEntries(entries);
      },
      subscribe(fn) {
        listeners.add(fn);
        startChannel();
        return () => {
          listeners.delete(fn);
          if (listeners.size === 0 && channel) {
            const previous = channel;
            channel = null;
            client.removeChannel(previous);
            setStatus('offline');
          }
        };
      },
      onStatus(fn) {
        statusListeners.add(fn);
        fn(status);
        return () => statusListeners.delete(fn);
      },
      families: crud('families'),
      categories: crud('categories'),
      items,
      expenses: crud('expenses'),
      settings: {
        set: (key, value) => request('保存活动设置', () =>
          client.from('settings').upsert({ key, value }, { onConflict: 'key' }).select().single())
      }
    };
  }

  window.BBQStore = { create };
})();
