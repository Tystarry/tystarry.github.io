const BS_CODE='import maya.cmds as cmds,json,math\n'+
'mod="__MOD__";abc="__ABC__"\n'+
'def sn(n):return n.split("|")[-1].split(":")[-1]\n'+
'def get_xf(n):\n'+
' t=cmds.getAttr(n+".t")[0];r=cmds.getAttr(n+".r")[0];s=cmds.getAttr(n+".s")[0]\n'+
' return{"t":[round(v,4)for v in t],"r":[round(v,4)for v in r],"s":[round(v,4)for v in s],"frozen":all(abs(v)<1e-6 for v in t)and all(abs(v)<1e-6 for v in r)and all(abs(v-1)<1e-6 for v in s)}\n'+
'def build_tree(root):\n'+
' # 递归构建层级树, 返回{name,path,is_mesh,is_group,vtx,xf,children:[],children_order:[names]}\n'+
' node={"name":sn(root),"path":root,"is_mesh":False,"is_group":True,"vtx":0,"xf":get_xf(root),"children":[],"child_order":[]}\n'+
' ch=cmds.listRelatives(root,children=True,type="transform",fullPath=True)or[]\n'+
' for c in ch:\n'+
'  sh=cmds.listRelatives(c,shapes=True,type="mesh",fullPath=True)or[]\n'+
'  if sh:\n'+
'   v=cmds.polyEvaluate(c,v=True)\n'+
'   fc=cmds.polyEvaluate(c,f=True)\n'+
'   mnode={"name":sn(c),"path":c,"is_mesh":True,"is_group":False,"vtx":v,"fcs":fc,"xf":get_xf(c),"children":[],"child_order":[],"shapes":[sn(s) for s in sh]}\n'+
'   node["children"].append(mnode)\n'+
'   node["child_order"].append(sn(c))\n'+
'  else:\n'+
'   sub=build_tree(c)\n'+
'   node["children"].append(sub)\n'+
'   node["child_order"].append(sn(c))\n'+
' return node\n'+
'def walk_tree(node,parent_name,depth,branch_id,result):\n'+
' # 深度优先遍历, 按大纲顺序输出扁平列表（组和mesh都输出）\n'+
' if not node["is_mesh"] and depth>0:\n'+
'  result.append({"name":node["name"],"parent":parent_name,"depth":depth,"branch":branch_id,"path":node["path"],"vtx":0,"xf":node["xf"],"is_mesh":False,"is_group":True})\n'+
' if node["is_mesh"]:\n'+
'  result.append({"name":node["name"],"parent":parent_name,"depth":depth,"branch":branch_id,"path":node["path"],"vtx":node["vtx"],"xf":node["xf"],"is_mesh":True,"shapes":node.get("shapes",[]),"fcs":node.get("fcs",0)})\n'+
' else:\n'+
'  for i,ch in enumerate(node["children"]):\n'+
'   walk_tree(ch,node["name"],depth+1,branch_id+"_"+str(i),result)\n'+
'def match_trees(mod_tree,abc_tree,issues):\n'+
' # 对比两棵树:组名+顺序+层级\n'+
' if mod_tree["name"]!=abc_tree["name"]:issues.append("组名不一致: mod."+mod_tree["name"]+" vs abc."+abc_tree["name"])\n'+
' if mod_tree["child_order"]!=abc_tree["child_order"]:issues.append("子级顺序不一致 @"+mod_tree["name"]+": mod"+str(mod_tree["child_order"])+" vs abc"+str(abc_tree["child_order"]))\n'+
' for i in range(min(len(mod_tree["children"]),len(abc_tree["children"]))):\n'+
'  mc=mod_tree["children"][i];ac=abc_tree["children"][i]\n'+
'  if mc["is_mesh"] and ac["is_mesh"]:continue  # mesh check later\n'+
'  if mc["is_mesh"]!=ac["is_mesh"]:\n'+
'   issues.append("类型不一致 @"+mc["name"]+": mod."+("mesh"if mc["is_mesh"]else"group")+" vs abc."+("mesh"if ac["is_mesh"]else"group"))\n'+
'   continue\n'+
'  if not mc["is_mesh"]:match_trees(mc,ac,issues)\n'+
'print("[ABC BS Diagnostic v3]")\n'+
'mod_root=cmds.ls("__MOD__",long=True)[0];abc_root=cmds.ls("__ABC__",long=True)[0]\n'+
'mod_tree=build_tree(mod_root);abc_tree=build_tree(abc_root)\n'+
'issues=[];match_trees(mod_tree,abc_tree,issues)\n'+
'if issues:\n'+
' for iss in issues:print("🏗 "+iss)\n'+
'else:print("🏗 层级结构一致")\n'+
'# 收集所有mesh\n'+
'mr={};mod_list=[];walk_tree(mod_tree,"",0,"M",mod_list)\n'+
'ar={};abc_list=[];walk_tree(abc_tree,"",0,"A",abc_list)\n'+
'for m in mod_list:\n'+
' if m["is_mesh"]:mr[m["name"]]=m\n'+
'for m in abc_list:\n'+
' if m["is_mesh"]:ar[m["name"]]=m\n'+
'# 按大纲顺序生成 mod/abc 两个列表\n'+
'mo=[];ao=[];ok=0;mm=0;nf=0;nh=0;no=0;ns=0;md={}\n'+
'# 冻结链检查辅助：收集所有节点(组+mesh)的冻结状态\n'+
'mfree={m["path"]:m["xf"]["frozen"] for m in mod_list}\n'+
'afree={m["path"]:m["xf"]["frozen"] for m in abc_list}\n'+
'for m in mod_list+abc_list:\n'+
' n=m["name"]\n'+
' if not m["is_mesh"]:continue\n'+
' if n in mr and n in ar and n not in md:\n'+
'  s="ok"if mr[n]["vtx"]==ar[n]["vtx"]else"mismatch"\n'+
'  if s=="ok":ok+=1\n'+
'  else:mm+=1\n'+
'  mfull=[sn(p)for p in mr[n]["path"].split("|")];afull=[sn(p)for p in ar[n]["path"].split("|")]\n'+
'  mrname=sn(mod_root);arname=sn(abc_root)\n'+
'  mod_parts=mfull[mfull.index(mrname):] if mrname in mfull else mfull\n'+
'  abc_parts=afull[afull.index(arname):] if arname in afull else afull\n'+
'  hm=mod_parts==abc_parts\n'+
'  if not hm:nh+=1\n'+
'  # shape 节点名对比（blendShape 按 shape 名匹配，名字不一致会连不上）\n'+
'  sm=mr[n]["shapes"][0] if mr[n]["shapes"] else ""\n'+
'  sa=ar[n]["shapes"][0] if ar[n]["shapes"] else ""\n'+
'  shm=sm==sa\n'+
'  if not shm:ns+=1\n'+
'  # 面数对比\n'+
'  fm=mr[n]["fcs"]==ar[n]["fcs"]\n'+
'  # 冻结链检查：mod 和 abc 两边的整条链（组+mesh）都查\n'+
'  unfrozen_nodes=[]\n'+
'  for ci in range(len(mfull)):\n'+
'   cum="|".join(mfull[:ci+1])\n'+
'   if cum in mfree and not mfree[cum]:unfrozen_nodes.append("mod:"+sn(cum))\n'+
'  for ci in range(len(afull)):\n'+
'   cum="|".join(afull[:ci+1])\n'+
'   if cum in afree and not afree[cum]:unfrozen_nodes.append("abc:"+sn(cum))\n'+
'  if unfrozen_nodes:nf+=1\n'+
'  md[n]={"mod_vtx":mr[n]["vtx"],"abc_vtx":ar[n]["vtx"],"mod_fcs":mr[n]["fcs"],"abc_fcs":ar[n]["fcs"],"status":s,"mod_transform":mr[n]["xf"],"abc_transform":ar[n]["xf"],"hierarchy_match":hm,"mod_chain":"|".join(mod_parts),"abc_chain":"|".join(abc_parts),"shape_match":shm,"mod_shape":sm,"abc_shape":sa,"face_match":fm,"unfrozen_nodes":unfrozen_nodes}\n'+
' elif n in mr and n not in ar and n not in mo:mo.append(n)\n'+
' elif n in ar and n not in mr and n not in ao:ao.append(n)\n'+
'# 顺序对照：对齐算法 — 单边独有空出，顺序错位标红（含组行和深度信息）\n'+
'ordered_pairs=[]\n'+
'mlist_info={m["name"]:m for m in mod_list};alist_info={m["name"]:m for m in abc_list}\n'+
'mnames=[m["name"] for m in mod_list];anames=[m["name"] for m in abc_list]\n'+
'i=j=0\n'+
'while i<len(mnames) or j<len(anames):\n'+
' if i<len(mnames) and j<len(anames) and mnames[i]==anames[j]:\n'+
'  mi=mlist_info[mnames[i]]\n'+
'  ordered_pairs.append({"mod":mnames[i],"abc":anames[j],"same":True,"is_group":not mi["is_mesh"],"depth":mi["depth"]})\n'+
'  i+=1;j+=1\n'+
' elif i<len(mnames) and j<len(anames) and mnames[i] not in anames and anames[j] not in mnames:\n'+
'  mi=mlist_info[mnames[i]]\n'+
'  ordered_pairs.append({"mod":mnames[i],"abc":anames[j],"same":False,"name_mismatch":True,"is_group":not mi["is_mesh"],"depth":mi["depth"]})\n'+
'  i+=1;j+=1;no+=1\n'+
' elif i<len(mnames) and mnames[i] not in anames:\n'+
'  mi=mlist_info[mnames[i]]\n'+
'  ordered_pairs.append({"mod":mnames[i],"abc":"","same":False,"mod_only_row":True,"is_group":not mi["is_mesh"],"depth":mi["depth"]})\n'+
'  i+=1;no+=1\n'+
' elif j<len(anames) and anames[j] not in mnames:\n'+
'  ai=alist_info[anames[j]]\n'+
'  ordered_pairs.append({"mod":"","abc":anames[j],"same":False,"abc_only_row":True,"is_group":not ai["is_mesh"],"depth":ai["depth"]})\n'+
'  j+=1;no+=1\n'+
' else:\n'+
'  mi=mlist_info[mnames[i]] if i<len(mnames) else {"is_mesh":True,"depth":0}\n'+
'  ordered_pairs.append({"mod":mnames[i] if i<len(mnames) else "","abc":anames[j] if j<len(anames) else "","same":False,"is_group":not mi["is_mesh"],"depth":mi["depth"]})\n'+
'  i+=1;j+=1;no+=1\n'+
'import datetime as dt\n'+
'r={"mod_group":mod,"abc_group":abc,"time":dt.datetime.now().strftime("%Y-%m-%d %H:%M:%S"),"summary":{"total_pairs":ok+mm,"ok":ok,"mismatch":mm,"mod_only":len(mo),"abc_only":len(ao),"not_frozen":nf,"hierarchy_mismatch":nh,"order_mismatch":no,"shape_mismatch":ns},"ordered_pairs":ordered_pairs,"mesh_data":md,"mod_only":mo,"abc_only":ao,"structure_issues":issues}\n'+
'\n'+
'print("\\n=== COPY JSON BELOW ===\\n"+json.dumps(r,ensure_ascii=False,indent=2))';
