do $$
begin
  lock table public.families in share row exclusive mode;
  if exists (select from public.families) then
    return;
  end if;

  insert into public.families (id, name, adults, kids, avatar, color, sort) values
    ('10000000-0000-4000-8000-000000000001', '第一家', 2, 1, 'preset:1', '#BD5538', 1),
    ('10000000-0000-4000-8000-000000000002', '第二家', 2, 1, 'preset:2', '#508052', 2),
    ('10000000-0000-4000-8000-000000000003', '第三家', 2, 1, 'preset:3', '#467D99', 3),
    ('10000000-0000-4000-8000-000000000004', '第四家', 2, 1, 'preset:4', '#966587', 4);

  insert into public.categories (id, section, name, sort) values
    ('20000000-0000-4000-8000-000000000001', 'purchase', '肉类及海鲜', 1),
    ('20000000-0000-4000-8000-000000000002', 'purchase', '蔬菜、主食、水果及零食', 2),
    ('20000000-0000-4000-8000-000000000003', 'purchase', '烧烤燃料、调料及公共消耗品', 3),
    ('20000000-0000-4000-8000-000000000004', 'purchase', '煮茶、咖啡及饮料', 4),
    ('20000000-0000-4000-8000-000000000005', 'gear', '公共装备', 5),
    ('20000000-0000-4000-8000-000000000006', 'self', '各家庭自行携带', 6);

  -- 肉类及海鲜
  insert into public.items (section, category_id, family_id, sort, name, qty, note)
  select 'purchase', '20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', sort, name, qty, note
  from (values
    (1, '羊肉', '1.2kg', '羊排、羊腿肉或羊肉串均可'),
    (2, '牛肉', '1.2kg', '牛排、牛肉片或牛肉粒均可'),
    (3, '鸡翅', '18个', null),
    (4, '五花肉或其他烤肉', '500g', null),
    (5, '烤香肠', '12根', null),
    (6, '大虾', '800g', null),
    (7, '鱿鱼', '500g', '可选'),
    (8, '肉类提前切好、腌制及冷藏', null, null)
  ) as entries(sort, name, qty, note);

  -- 蔬菜、主食、水果及零食
  insert into public.items (section, category_id, family_id, sort, name, qty, note)
  select 'purchase', '20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000002', sort, name, qty, note
  from (values
    (1, '玉米', '6根', null),
    (2, '红薯', '4个', null),
    (3, '土豆', '4个', null),
    (4, '金针菇', '3包', null),
    (5, '香菇', '400g', null),
    (6, '青椒、茄子、洋葱', '适量', null),
    (7, '馒头或面包', '10个', null),
    (8, '炒饭或凉面', '1kg', null),
    (9, '西瓜', '1个', '小'),
    (10, '柚子', '2个', null),
    (11, '葡萄', '500–800g', null),
    (12, '橘子', '8个', null),
    (13, '薯片', '3包', null),
    (14, '饼干及坚果', null, null),
    (15, '下午茶糕点', null, null),
    (16, '棉花糖', '2包', null)
  ) as entries(sort, name, qty, note);

  -- 烧烤燃料、调料及公共消耗品
  insert into public.items (section, category_id, family_id, sort, name, qty, note)
  select 'purchase', '20000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000003', sort, name, qty, note
  from (values
    (1, '木炭', '5–6kg', null),
    (2, '引火块', null, null),
    (3, '锡纸', '2卷', null),
    (4, '锡纸烤盘', '4–6个', null),
    (5, '烧烤签及棉花糖烤签', null, null),
    (6, '食用油', null, null),
    (7, '孜然粉、孜然粒', null, null),
    (8, '辣椒粉、盐、黑胡椒', null, null),
    (9, '烧烤酱、蒜蓉酱、番茄酱', null, null),
    (10, '餐盘', '30个', null),
    (11, '筷子、叉子及勺子', '各20套', null),
    (12, '一次性桌布', '3张', null),
    (13, '厨房纸', '2卷', null),
    (14, '湿纸巾', '3包', null),
    (15, '洗手液', null, null),
    (16, '大号垃圾袋', '8个', null),
    (17, '食品保鲜袋', null, null)
  ) as entries(sort, name, qty, note);

  -- 煮茶、咖啡及饮料
  insert into public.items (section, category_id, family_id, sort, name, qty, note)
  select 'purchase', '20000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000004', sort, name, qty, note
  from (values
    (1, '饮用水', '15升', null),
    (2, '煮茶及咖啡专用饮用水', '5升', null),
    (3, '可乐、雪碧', '共4升', null),
    (4, '儿童果汁', '10盒', null),
    (5, '冰块', '4kg', null),
    (6, '红茶、绿茶、普洱茶', null, null),
    (7, '挂耳咖啡或手冲咖啡', '15份', null),
    (8, '牛奶、糖、蜂蜜', null, null),
    (9, '儿童热巧克力', null, null),
    (10, '卡式炉配套燃气罐', '2–3罐', null),
    (11, '耐热茶杯及咖啡杯', '20个', null),
    (12, '冷饮杯', '20个', null)
  ) as entries(sort, name, qty, note);

  -- 公共装备
  insert into public.items (section, category_id, family_id, sort, name, qty, note)
  select 'gear', '20000000-0000-4000-8000-000000000005', null, sort, name, qty, note
  from (values
    (1, '离地式烧烤炉', '2个', null),
    (2, '烧烤夹', '4把', '生熟分开'),
    (3, '烧烤网及刷油刷', '各2个', null),
    (4, '长柄点火器', '2个', null),
    (5, '耐热手套', '2副', null),
    (6, '菜刀、剪刀及砧板', '2套', null),
    (7, '保温冷藏箱', '2个', null),
    (8, '便携式卡式炉', '1–2个', null),
    (9, '烧水壶', '1–2个', null),
    (10, '茶壶及茶具', '1–2套', null),
    (11, '咖啡冲泡工具', '1套', null),
    (12, '保温壶', '2个', '提前装热水'),
    (13, '折叠桌', '3张', null),
    (14, '野餐垫', '2张', null),
    (15, '露营灯', '3个', null),
    (16, '手电筒或头灯', '2–3个', null),
    (17, '蓝牙音箱', '1个', null),
    (18, '羽毛球拍', '4把', null),
    (19, '足球、排球', '各1个', null),
    (20, '飞盘、风筝', '各1–2个', null),
    (21, '泡泡机', '1个', null),
    (22, 'UNO及扑克牌', '各1套', null),
    (23, '儿童望远镜', '1个', null),
    (24, '洗手及清洁用水', '10升', null),
    (25, '急救包', '1套', null),
    (26, '便携式灭火器', '1–2个', null),
    (27, '独立灭火用水', '适量', null),
    (28, '带盖金属炭灰容器', '1个', null)
  ) as entries(sort, name, qty, note);

  -- 各家庭自行携带
  insert into public.items (section, category_id, family_id, sort, name, qty, note)
  select 'self', '20000000-0000-4000-8000-000000000006', null, sort, name, qty, note
  from (values
    (1, '折叠椅', null, '按照自家人数携带'),
    (2, '儿童自行车或滑板车', null, '强烈建议'),
    (3, '儿童头盔及护具', null, null),
    (4, '挖沙工具及沙桶', null, null),
    (5, '儿童喜欢的玩具', null, null),
    (6, '成人及儿童防风保暖外套', null, null),
    (7, '儿童备用衣服及袜子', null, null),
    (8, '保暖毯', null, null),
    (9, '防晒霜及驱蚊液', null, null),
    (10, '个人常用药品', null, null),
    (11, '手机及充电宝', null, null),
    (12, '个人喜欢的其他食品及饮料', null, null)
  ) as entries(sort, name, qty, note);

  insert into public.settings (key, value) values
    ('event', '{"title":"Al Wathba Lake 家庭烧烤","date":"2026-12-12","start":"15:00","end":"20:30","place":"Al Wathba Lake Camp","mapUrl":"https://maps.google.com/?q=Al+Wathba+Lake+Camp"}'),
    ('schedule', '[
      {"time":"15:00","text":"全体到达、搭建营地"},
      {"time":"15:30","text":"煮茶、咖啡、下午茶"},
      {"time":"15:30–16:30","text":"儿童骑自行车、玩沙、放风筝、球类运动"},
      {"time":"16:30","text":"点炭、开始烧烤"},
      {"time":"17:00–17:30","text":"环湖散步、欣赏日落、集体合影"},
      {"time":"17:30–19:00","text":"烧烤晚餐"},
      {"time":"19:00–20:00","text":"喝茶、咖啡、烤棉花糖、聊天、桌游"},
      {"time":"20:00–20:30","text":"清理营地、返程"}
    ]');
end;
$$;
