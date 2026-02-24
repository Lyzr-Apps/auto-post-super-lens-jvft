'use client'

import React, { useState, useEffect } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { listSchedules, pauseSchedule, resumeSchedule, cronToHuman } from '@/lib/scheduler'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { FiZap, FiEdit, FiCalendar, FiArchive, FiPlus, FiX, FiBookmark, FiChevronLeft, FiChevronRight, FiClock, FiLoader, FiCheck, FiAlertCircle, FiSearch, FiArrowRight, FiTrash2, FiCopy, FiPlay, FiPause } from 'react-icons/fi'

// ============================================================================
// TYPES
// ============================================================================

interface IdeaItem {
  title: string
  angle: string
  heat: string
  direction: string
  isFavorited?: boolean
}

interface TitleOption {
  text: string
  style: string
}

interface ScriptData {
  titles: TitleOption[]
  script: {
    opening: string
    body: string
    closing: string
  }
  description: string
  tags: string[]
  estimated_duration: string
}

interface ContentItem {
  id: string
  title: string
  status: 'draft' | 'scheduled' | 'published'
  createdAt: string
  scheduledAt?: string
  idea: IdeaItem
  script?: ScriptData
  selectedTitle?: string
}

interface PublishResult {
  final_title: string
  formatted_script: string
  publish_description: string
  final_tags: string[]
  checklist: string[]
  content_summary: string
  publish_status: string
}

// ============================================================================
// CONSTANTS
// ============================================================================

const IDEA_AGENT_ID = '699d4f6141645707cdaec53e'
const SCRIPT_AGENT_ID = '699d4f622404f4569017eb26'
const PUBLISH_AGENT_ID = '699d4f62297c32c1e1fbc950'
const SCHEDULE_ID = '699d4f6b399dfadeac38efeb'

const AGENT_INFO = [
  { id: IDEA_AGENT_ID, name: 'Idea Generator', purpose: '生成视频内容创意' },
  { id: SCRIPT_AGENT_ID, name: 'Script Writer', purpose: '编写完整视频文案' },
  { id: PUBLISH_AGENT_ID, name: 'Publish Scheduler', purpose: '整理发布内容包' },
]

// ============================================================================
// SAMPLE DATA
// ============================================================================

const SAMPLE_IDEAS: IdeaItem[] = [
  { title: '人工智能如何改变日常生活', angle: '从早晨闹钟到晚间推荐，AI已渗透生活每个角落', heat: 'high', direction: '纪录片风格，展示一天中AI的无形存在', isFavorited: false },
  { title: '5个被低估的效率工具', angle: '大多数人不知道的免费提效神器', heat: 'medium', direction: '快节奏实测评比，每个工具60秒展示', isFavorited: false },
  { title: '极简主义生活30天挑战', angle: '当一个科技博主试图断舍离', heat: 'high', direction: 'Vlog记录每日变化与心理感受', isFavorited: false },
  { title: '未来城市交通全景预测', angle: '从飞行汽车到地下隧道，交通革命即将到来', heat: 'medium', direction: '3D动画演示未来出行场景', isFavorited: false },
  { title: '一杯咖啡的全球旅程', angle: '从埃塞俄比亚种植到你手中的拿铁', heat: 'low', direction: '故事线叙事，跟随咖啡豆的旅程', isFavorited: false },
  { title: '编程入门：你的第一个网页', angle: '零基础观众也能跟着做的HTML教程', heat: 'high', direction: '屏幕录制+真人讲解，分步骤教学', isFavorited: false },
]

const SAMPLE_SCRIPT: ScriptData = {
  titles: [
    { text: '人工智能悄悄改变了你的一天', style: '悬念式' },
    { text: 'AI无处不在：你可能没意识到的10个场景', style: '数据式' },
    { text: '当AI成为你最亲密的"隐形助手"', style: '拟人式' },
  ],
  script: {
    opening: '你今天早上醒来，闹钟在最佳时间叫醒了你——这不是巧合，而是AI分析了你的睡眠周期。你打开手机，新闻推送精准命中你的兴趣……AI已经在你还没完全清醒时，就开始为你服务了。',
    body: '让我们一起走过普通一天中AI的隐形足迹：\n\n早餐时，你的智能音箱播报天气和路况，帮你规划出行路线。地图导航实时避开拥堵——这背后是数百万数据点的即时分析。\n\n工作中，邮件自动分类、拼写检查、智能回复建议……每一个小功能都是AI在默默运转。视频会议中的背景虚化、噪音消除，同样如此。\n\n午餐外卖推荐、下午的音乐播放列表、晚间的视频推荐——AI在你每一个选择的背后，都在学习和适应。',
    closing: '所以下次当你觉得手机"好像读懂了你的心思"时，没错，AI确实在努力理解你。关注我，下一期我们聊聊如何保护你在AI时代的隐私。觉得有用的话，别忘了点赞和转发！',
  },
  description: '探索人工智能如何悄然融入日常生活的方方面面。从智能闹钟到个性化推荐，本视频带你走过AI服务你的完整一天，揭示技术如何在无形中提升我们的生活体验。',
  tags: ['人工智能', 'AI日常', '科技生活', '智能助手', '未来科技', '科普'],
  estimated_duration: '8-10分钟',
}

const SAMPLE_CONTENT: ContentItem[] = [
  {
    id: 'sample-1',
    title: '人工智能如何改变日常生活',
    status: 'published',
    createdAt: '2025-02-20T10:00:00Z',
    idea: SAMPLE_IDEAS[0],
    script: SAMPLE_SCRIPT,
    selectedTitle: '人工智能悄悄改变了你的一天',
  },
  {
    id: 'sample-2',
    title: '5个被低估的效率工具',
    status: 'scheduled',
    createdAt: '2025-02-22T14:00:00Z',
    scheduledAt: '2025-02-25T09:00:00Z',
    idea: SAMPLE_IDEAS[1],
    selectedTitle: '5个被低估的效率工具',
  },
  {
    id: 'sample-3',
    title: '极简主义生活30天挑战',
    status: 'draft',
    createdAt: '2025-02-23T16:00:00Z',
    idea: SAMPLE_IDEAS[2],
    selectedTitle: '极简主义生活30天挑战',
  },
]

// ============================================================================
// HELPERS
// ============================================================================

function parseAgentResponse(result: any): any {
  let data: any = null
  if (result?.response?.result) {
    data = result.response.result
  } else if (result?.response) {
    data = result.response
  } else {
    data = result
  }
  if (typeof data === 'string') {
    try {
      data = JSON.parse(data)
    } catch {
      return { text: data }
    }
  }
  if (data?.result && typeof data.result === 'string') {
    try {
      data = JSON.parse(data.result)
    } catch {
      // keep as is
    }
  }
  return data
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-3 mb-1 font-serif">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-3 mb-1 font-serif">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-4 mb-2 font-serif">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm leading-relaxed">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part
  )
}

function getHeatColor(heat: string): string {
  const h = (heat ?? '').toLowerCase()
  if (h === 'high') return 'bg-red-600 text-white'
  if (h === 'medium') return 'bg-amber-500 text-white'
  return 'bg-muted text-muted-foreground'
}

function getHeatLabel(heat: string): string {
  const h = (heat ?? '').toLowerCase()
  if (h === 'high') return '热度高'
  if (h === 'medium') return '热度中'
  return '热度低'
}

function getStatusBadge(status: string) {
  if (status === 'published') return <Badge className="bg-green-600 text-white border-0">已发布</Badge>
  if (status === 'scheduled') return <Badge className="bg-blue-600 text-white border-0">已排期</Badge>
  return <Badge variant="secondary">草稿</Badge>
}

function generateId(): string {
  return 'c-' + Math.random().toString(36).substring(2, 11) + Date.now().toString(36)
}

function formatDateStr(d: string | undefined): string {
  if (!d) return '--'
  try {
    return new Date(d).toLocaleDateString('zh-CN', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
  } catch {
    return d
  }
}

// ============================================================================
// ERROR BOUNDARY
// ============================================================================

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2 font-serif">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground text-sm">Try again</button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ============================================================================
// SIDEBAR COMPONENT
// ============================================================================

function Sidebar({
  activeScreen,
  setActiveScreen,
  activeAgentId,
}: {
  activeScreen: string
  setActiveScreen: (s: 'workshop' | 'editor' | 'calendar' | 'library') => void
  activeAgentId: string | null
}) {
  const navItems: { key: 'workshop' | 'editor' | 'calendar' | 'library'; label: string; sublabel: string; icon: React.ReactNode }[] = [
    { key: 'workshop', label: '创意工作台', sublabel: 'Creative Workshop', icon: <FiZap size={18} /> },
    { key: 'editor', label: '文案编辑', sublabel: 'Script Editor', icon: <FiEdit size={18} /> },
    { key: 'calendar', label: '发布日历', sublabel: 'Publish Calendar', icon: <FiCalendar size={18} /> },
    { key: 'library', label: '内容库', sublabel: 'Content Library', icon: <FiArchive size={18} /> },
  ]

  return (
    <div className="w-64 border-r border-border bg-card flex flex-col h-screen fixed left-0 top-0 z-40">
      <div className="p-6 border-b border-border">
        <h1 className="font-serif text-lg font-bold tracking-tight text-foreground">Video Content</h1>
        <p className="text-xs text-muted-foreground mt-1 font-sans">Automation Assistant</p>
      </div>

      <nav className="flex-1 p-4 space-y-1">
        {navItems.map((item) => (
          <button
            key={item.key}
            onClick={() => setActiveScreen(item.key)}
            className={cn(
              'w-full flex items-center gap-3 px-3 py-3 text-left transition-colors',
              activeScreen === item.key
                ? 'bg-primary text-primary-foreground'
                : 'text-foreground hover:bg-secondary'
            )}
          >
            {item.icon}
            <div>
              <div className="text-sm font-medium">{item.label}</div>
              <div className={cn('text-xs', activeScreen === item.key ? 'text-primary-foreground/70' : 'text-muted-foreground')}>{item.sublabel}</div>
            </div>
          </button>
        ))}
      </nav>

      <div className="p-4 border-t border-border">
        <div className="text-xs text-muted-foreground mb-3 font-medium uppercase tracking-wider">AI Agents</div>
        <div className="space-y-2">
          {AGENT_INFO.map((agent) => (
            <div key={agent.id} className="flex items-center gap-2 text-xs">
              <div className={cn('w-1.5 h-1.5 flex-shrink-0', activeAgentId === agent.id ? 'bg-green-500 animate-pulse' : 'bg-muted-foreground/40')} />
              <div>
                <span className="font-medium text-foreground">{agent.name}</span>
                <span className="text-muted-foreground ml-1">- {agent.purpose}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// ============================================================================
// SKELETON CARDS
// ============================================================================

function IdeaSkeletonGrid() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="border border-border p-6 animate-pulse bg-card">
          <div className="h-5 bg-muted w-3/4 mb-4" />
          <div className="h-4 bg-muted w-full mb-2" />
          <div className="h-4 bg-muted w-2/3 mb-4" />
          <div className="flex justify-between items-center mt-4">
            <div className="h-6 bg-muted w-16" />
            <div className="h-8 bg-muted w-24" />
          </div>
        </div>
      ))}
    </div>
  )
}

function ScriptSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-5 bg-muted w-1/3 mb-2" />
      <div className="space-y-2">
        <div className="h-4 bg-muted w-full" />
        <div className="h-4 bg-muted w-5/6" />
        <div className="h-4 bg-muted w-4/5" />
      </div>
      <div className="h-5 bg-muted w-1/4 mt-6 mb-2" />
      <div className="space-y-2">
        <div className="h-4 bg-muted w-full" />
        <div className="h-4 bg-muted w-full" />
        <div className="h-4 bg-muted w-3/4" />
      </div>
      <div className="h-5 bg-muted w-1/4 mt-6 mb-2" />
      <div className="space-y-2">
        <div className="h-4 bg-muted w-full" />
        <div className="h-4 bg-muted w-2/3" />
      </div>
    </div>
  )
}

// ============================================================================
// SCREEN 1: CREATIVE WORKSHOP
// ============================================================================

function WorkshopScreen({
  domains,
  setDomains,
  ideas,
  setIdeas,
  ideasLoading,
  setIdeasLoading,
  selectedIdea,
  setSelectedIdea,
  favorites,
  setFavorites,
  setActiveScreen,
  setActiveAgentId,
  showSampleData,
  domainSummary,
  setDomainSummary,
  trendInsights,
  setTrendInsights,
  statusMessage,
  setStatusMessage,
}: {
  domains: string[]
  setDomains: React.Dispatch<React.SetStateAction<string[]>>
  ideas: IdeaItem[]
  setIdeas: React.Dispatch<React.SetStateAction<IdeaItem[]>>
  ideasLoading: boolean
  setIdeasLoading: React.Dispatch<React.SetStateAction<boolean>>
  selectedIdea: IdeaItem | null
  setSelectedIdea: React.Dispatch<React.SetStateAction<IdeaItem | null>>
  favorites: IdeaItem[]
  setFavorites: React.Dispatch<React.SetStateAction<IdeaItem[]>>
  setActiveScreen: (s: 'workshop' | 'editor' | 'calendar' | 'library') => void
  setActiveAgentId: React.Dispatch<React.SetStateAction<string | null>>
  showSampleData: boolean
  domainSummary: string
  setDomainSummary: React.Dispatch<React.SetStateAction<string>>
  trendInsights: string
  setTrendInsights: React.Dispatch<React.SetStateAction<string>>
  statusMessage: { type: 'success' | 'error'; text: string } | null
  setStatusMessage: React.Dispatch<React.SetStateAction<{ type: 'success' | 'error'; text: string } | null>>
}) {
  const [newDomain, setNewDomain] = useState('')

  const displayIdeas = showSampleData && ideas.length === 0 ? SAMPLE_IDEAS : ideas

  const handleAddDomain = () => {
    const trimmed = newDomain.trim()
    if (trimmed && !domains.includes(trimmed)) {
      setDomains((prev) => [...prev, trimmed])
    }
    setNewDomain('')
  }

  const handleRemoveDomain = (d: string) => {
    setDomains((prev) => prev.filter((x) => x !== d))
  }

  const handleGenerate = async () => {
    if (domains.length === 0) {
      setStatusMessage({ type: 'error', text: '请先添加至少一个内容领域标签' })
      return
    }
    setIdeasLoading(true)
    setStatusMessage(null)
    setActiveAgentId(IDEA_AGENT_ID)
    try {
      const message = `请为以下内容领域生成今日视频创意：${domains.join('、')}。目标受众：普通大众。`
      const result = await callAIAgent(message, IDEA_AGENT_ID)
      if (result.success) {
        const data = parseAgentResponse(result)
        const ideasArr = Array.isArray(data?.ideas) ? data.ideas : []
        const mapped: IdeaItem[] = ideasArr.map((item: any) => ({
          title: item?.title ?? '',
          angle: item?.angle ?? '',
          heat: item?.heat ?? 'low',
          direction: item?.direction ?? '',
          isFavorited: false,
        }))
        setIdeas(mapped)
        setDomainSummary(data?.domain_summary ?? '')
        setTrendInsights(data?.trend_insights ?? '')
        setStatusMessage({ type: 'success', text: `成功生成 ${mapped.length} 个创意` })
      } else {
        setStatusMessage({ type: 'error', text: result?.error ?? '生成失败，请重试' })
      }
    } catch {
      setStatusMessage({ type: 'error', text: '网络错误，请重试' })
    } finally {
      setIdeasLoading(false)
      setActiveAgentId(null)
    }
  }

  const handleSelectIdea = (idea: IdeaItem) => {
    setSelectedIdea(idea)
    setActiveScreen('editor')
  }

  const handleToggleFavorite = (idea: IdeaItem) => {
    setIdeas((prev) =>
      prev.map((i) =>
        i.title === idea.title ? { ...i, isFavorited: !i.isFavorited } : i
      )
    )
    const isFav = favorites.some((f) => f.title === idea.title)
    if (isFav) {
      setFavorites((prev) => prev.filter((f) => f.title !== idea.title))
    } else {
      setFavorites((prev) => [...prev, { ...idea, isFavorited: true }])
    }
  }

  useEffect(() => {
    if (statusMessage?.type === 'success') {
      const t = setTimeout(() => setStatusMessage(null), 3000)
      return () => clearTimeout(t)
    }
  }, [statusMessage, setStatusMessage])

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-serif text-2xl font-bold tracking-tight text-foreground">创意工作台</h2>
        <p className="text-sm text-muted-foreground mt-1 font-sans">配置内容领域，生成今日视频创意</p>
      </div>

      {/* Domain Tags Bar */}
      <Card className="border border-border shadow-none">
        <CardContent className="pt-6">
          <Label className="text-xs uppercase tracking-wider text-muted-foreground font-medium mb-3 block">内容领域标签</Label>
          <div className="flex flex-wrap gap-2 mb-4">
            {domains.map((d) => (
              <Badge key={d} variant="secondary" className="px-3 py-1.5 text-sm font-sans flex items-center gap-1.5">
                {d}
                <button onClick={() => handleRemoveDomain(d)} className="hover:text-destructive transition-colors"><FiX size={12} /></button>
              </Badge>
            ))}
          </div>
          <div className="flex gap-2">
            <Input
              placeholder="添加领域标签（如：美食、旅行）"
              value={newDomain}
              onChange={(e) => setNewDomain(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAddDomain()}
              className="flex-1 font-sans"
            />
            <Button variant="outline" onClick={handleAddDomain} className="gap-1">
              <FiPlus size={14} />
              添加
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Generate Button */}
      <div className="flex items-center gap-4">
        <Button
          onClick={handleGenerate}
          disabled={ideasLoading}
          className="gap-2 px-8 py-3 text-sm font-medium"
          size="lg"
        >
          {ideasLoading ? (
            <>
              <FiLoader size={16} className="animate-spin" />
              正在生成创意...
            </>
          ) : (
            <>
              <FiZap size={16} />
              生成今日创意
            </>
          )}
        </Button>
        {statusMessage && (
          <div className={cn('flex items-center gap-2 text-sm', statusMessage.type === 'success' ? 'text-green-600' : 'text-red-600')}>
            {statusMessage.type === 'success' ? <FiCheck size={14} /> : <FiAlertCircle size={14} />}
            {statusMessage.text}
          </div>
        )}
      </div>

      {/* Domain Summary & Trend Insights */}
      {(domainSummary || trendInsights) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {domainSummary && (
            <Card className="border border-border shadow-none">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-serif font-bold tracking-tight">领域概要</CardTitle>
              </CardHeader>
              <CardContent>{renderMarkdown(domainSummary)}</CardContent>
            </Card>
          )}
          {trendInsights && (
            <Card className="border border-border shadow-none">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-serif font-bold tracking-tight">趋势洞察</CardTitle>
              </CardHeader>
              <CardContent>{renderMarkdown(trendInsights)}</CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Ideas Grid */}
      {ideasLoading ? (
        <IdeaSkeletonGrid />
      ) : displayIdeas.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {displayIdeas.map((idea, idx) => (
            <Card key={idx} className="border border-border shadow-none relative group hover:border-foreground/30 transition-colors">
              <button
                onClick={() => handleToggleFavorite(idea)}
                className={cn('absolute top-4 right-4 p-1 transition-colors', idea.isFavorited ? 'text-amber-500' : 'text-muted-foreground/40 hover:text-muted-foreground')}
              >
                <FiBookmark size={16} fill={idea.isFavorited ? 'currentColor' : 'none'} />
              </button>
              <CardContent className="pt-6 pb-4">
                <h3 className="font-serif text-base font-bold tracking-tight mb-2 pr-8">{idea.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed mb-2 font-sans">{idea.angle}</p>
                <p className="text-xs text-muted-foreground leading-relaxed mb-4 font-sans"><span className="font-medium text-foreground">拍摄方向：</span>{idea.direction}</p>
                <div className="flex items-center justify-between">
                  <Badge className={cn('text-xs', getHeatColor(idea.heat))}>{getHeatLabel(idea.heat)}</Badge>
                  <Button size="sm" variant="outline" onClick={() => handleSelectIdea(idea)} className="gap-1 text-xs">
                    选择此创意
                    <FiArrowRight size={12} />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="border border-border shadow-none">
          <CardContent className="py-16 text-center">
            <FiZap size={32} className="mx-auto text-muted-foreground/30 mb-4" />
            <p className="text-muted-foreground font-sans">点击"生成今日创意"开始获取视频内容灵感</p>
            <p className="text-xs text-muted-foreground mt-2 font-sans">配置上方的内容领域标签以获得更精准的创意</p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

// ============================================================================
// SCREEN 2: SCRIPT EDITOR
// ============================================================================

function EditorScreen({
  selectedIdea,
  script,
  setScript,
  scriptLoading,
  setScriptLoading,
  selectedTitleIndex,
  setSelectedTitleIndex,
  setActiveAgentId,
  contentQueue,
  setContentQueue,
  showSampleData,
  setActiveScreen,
}: {
  selectedIdea: IdeaItem | null
  script: ScriptData | null
  setScript: React.Dispatch<React.SetStateAction<ScriptData | null>>
  scriptLoading: boolean
  setScriptLoading: React.Dispatch<React.SetStateAction<boolean>>
  selectedTitleIndex: number
  setSelectedTitleIndex: React.Dispatch<React.SetStateAction<number>>
  setActiveAgentId: React.Dispatch<React.SetStateAction<string | null>>
  contentQueue: ContentItem[]
  setContentQueue: React.Dispatch<React.SetStateAction<ContentItem[]>>
  showSampleData: boolean
  setActiveScreen: (s: 'workshop' | 'editor' | 'calendar' | 'library') => void
}) {
  const [editorStatus, setEditorStatus] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [showScheduleDialog, setShowScheduleDialog] = useState(false)
  const [scheduleDate, setScheduleDate] = useState('')
  const [scheduleTime, setScheduleTime] = useState('09:00')
  const [publishResult, setPublishResult] = useState<PublishResult | null>(null)
  const [publishLoading, setPublishLoading] = useState(false)
  const [newTag, setNewTag] = useState('')

  const displayScript = showSampleData && !script && selectedIdea ? SAMPLE_SCRIPT : script
  const displayIdea = selectedIdea ?? (showSampleData ? SAMPLE_IDEAS[0] : null)

  useEffect(() => {
    if (editorStatus?.type === 'success') {
      const t = setTimeout(() => setEditorStatus(null), 3000)
      return () => clearTimeout(t)
    }
  }, [editorStatus])

  const handleGenerateScript = async () => {
    if (!displayIdea) return
    setScriptLoading(true)
    setEditorStatus(null)
    setActiveAgentId(SCRIPT_AGENT_ID)
    try {
      const message = `请根据以下创意生成完整视频文案：\n标题：${displayIdea.title}\n角度：${displayIdea.angle}\n拍摄方向：${displayIdea.direction}`
      const result = await callAIAgent(message, SCRIPT_AGENT_ID)
      if (result.success) {
        const data = parseAgentResponse(result)
        const parsed: ScriptData = {
          titles: Array.isArray(data?.titles) ? data.titles.map((t: any) => ({ text: t?.text ?? '', style: t?.style ?? '' })) : [],
          script: {
            opening: data?.script?.opening ?? '',
            body: data?.script?.body ?? '',
            closing: data?.script?.closing ?? '',
          },
          description: data?.description ?? '',
          tags: Array.isArray(data?.tags) ? data.tags : [],
          estimated_duration: data?.estimated_duration ?? '',
        }
        setScript(parsed)
        setSelectedTitleIndex(0)
        setEditorStatus({ type: 'success', text: '文案生成成功' })
      } else {
        setEditorStatus({ type: 'error', text: result?.error ?? '生成失败，请重试' })
      }
    } catch {
      setEditorStatus({ type: 'error', text: '网络错误，请重试' })
    } finally {
      setScriptLoading(false)
      setActiveAgentId(null)
    }
  }

  const handleSchedulePublish = () => {
    if (!scheduleDate || !scheduleTime) return
    const selectedTitle = Array.isArray(displayScript?.titles) && displayScript.titles[selectedTitleIndex]
      ? displayScript.titles[selectedTitleIndex].text
      : displayIdea?.title ?? ''

    const item: ContentItem = {
      id: generateId(),
      title: selectedTitle,
      status: 'scheduled',
      createdAt: new Date().toISOString(),
      scheduledAt: `${scheduleDate}T${scheduleTime}:00`,
      idea: displayIdea!,
      script: displayScript ?? undefined,
      selectedTitle,
    }
    setContentQueue((prev) => [...prev, item])
    setShowScheduleDialog(false)
    setEditorStatus({ type: 'success', text: `已安排发布：${scheduleDate} ${scheduleTime}` })
  }

  const handleGeneratePublishPackage = async () => {
    if (!displayScript || !displayIdea) return
    setPublishLoading(true)
    setEditorStatus(null)
    setActiveAgentId(PUBLISH_AGENT_ID)
    const selectedTitle = Array.isArray(displayScript?.titles) && displayScript.titles[selectedTitleIndex]
      ? displayScript.titles[selectedTitleIndex].text
      : displayIdea.title
    try {
      const message = `请整理以下视频内容的发布包：\n标题：${selectedTitle}\n开场白：${displayScript.script?.opening ?? ''}\n正文：${displayScript.script?.body ?? ''}\n结尾：${displayScript.script?.closing ?? ''}\n描述：${displayScript.description ?? ''}\n标签：${Array.isArray(displayScript.tags) ? displayScript.tags.join('、') : ''}`
      const result = await callAIAgent(message, PUBLISH_AGENT_ID)
      if (result.success) {
        const data = parseAgentResponse(result)
        setPublishResult({
          final_title: data?.final_title ?? '',
          formatted_script: data?.formatted_script ?? '',
          publish_description: data?.publish_description ?? '',
          final_tags: Array.isArray(data?.final_tags) ? data.final_tags : [],
          checklist: Array.isArray(data?.checklist) ? data.checklist : [],
          content_summary: data?.content_summary ?? '',
          publish_status: data?.publish_status ?? '',
        })
        setEditorStatus({ type: 'success', text: '发布包已生成' })
      } else {
        setEditorStatus({ type: 'error', text: result?.error ?? '生成失败' })
      }
    } catch {
      setEditorStatus({ type: 'error', text: '网络错误' })
    } finally {
      setPublishLoading(false)
      setActiveAgentId(null)
    }
  }

  const updateScriptField = (section: 'opening' | 'body' | 'closing', value: string) => {
    if (!script) return
    setScript((prev) => prev ? { ...prev, script: { ...prev.script, [section]: value } } : prev)
  }

  const updateDescription = (value: string) => {
    if (!script) return
    setScript((prev) => prev ? { ...prev, description: value } : prev)
  }

  const removeTag = (tag: string) => {
    if (!script) return
    setScript((prev) => prev ? { ...prev, tags: Array.isArray(prev.tags) ? prev.tags.filter((t) => t !== tag) : [] } : prev)
  }

  const addTag = () => {
    const trimmed = newTag.trim()
    if (!trimmed || !script) return
    setScript((prev) => prev ? { ...prev, tags: [...(Array.isArray(prev.tags) ? prev.tags : []), trimmed] } : prev)
    setNewTag('')
  }

  if (!displayIdea) {
    return (
      <div className="space-y-8">
        <div>
          <h2 className="font-serif text-2xl font-bold tracking-tight text-foreground">文案编辑</h2>
          <p className="text-sm text-muted-foreground mt-1 font-sans">先在创意工作台选择一个创意</p>
        </div>
        <Card className="border border-border shadow-none">
          <CardContent className="py-16 text-center">
            <FiEdit size={32} className="mx-auto text-muted-foreground/30 mb-4" />
            <p className="text-muted-foreground font-sans mb-4">还没有选择创意</p>
            <Button variant="outline" onClick={() => setActiveScreen('workshop')} className="gap-2">
              <FiChevronLeft size={14} />
              返回创意工作台
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-serif text-2xl font-bold tracking-tight text-foreground">文案编辑</h2>
        <p className="text-sm text-muted-foreground mt-1 font-sans">基于创意生成、编辑并排期视频文案</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Panel - Selected Idea */}
        <div className="lg:col-span-1 space-y-4">
          <Card className="border border-border shadow-none">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-serif font-bold tracking-tight">选中的创意</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <h3 className="font-serif font-bold text-base tracking-tight">{displayIdea.title}</h3>
              <div>
                <Label className="text-xs text-muted-foreground">创意角度</Label>
                <p className="text-sm font-sans leading-relaxed">{displayIdea.angle}</p>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">拍摄方向</Label>
                <p className="text-sm font-sans leading-relaxed">{displayIdea.direction}</p>
              </div>
              <Badge className={cn('text-xs', getHeatColor(displayIdea.heat))}>{getHeatLabel(displayIdea.heat)}</Badge>
            </CardContent>
          </Card>

          <Button
            onClick={handleGenerateScript}
            disabled={scriptLoading}
            className="w-full gap-2"
          >
            {scriptLoading ? (
              <><FiLoader size={14} className="animate-spin" />正在生成文案...</>
            ) : (
              <><FiEdit size={14} />生成文案</>
            )}
          </Button>

          {editorStatus && (
            <div className={cn('flex items-center gap-2 text-sm px-1', editorStatus.type === 'success' ? 'text-green-600' : 'text-red-600')}>
              {editorStatus.type === 'success' ? <FiCheck size={14} /> : <FiAlertCircle size={14} />}
              {editorStatus.text}
            </div>
          )}

          {displayScript?.estimated_duration && (
            <Card className="border border-border shadow-none">
              <CardContent className="pt-4 pb-4 flex items-center gap-2">
                <FiClock size={14} className="text-muted-foreground" />
                <span className="text-sm font-sans">预估时长：<strong>{displayScript.estimated_duration}</strong></span>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right Panel - Script Editor */}
        <div className="lg:col-span-2 space-y-6">
          {scriptLoading ? (
            <Card className="border border-border shadow-none">
              <CardContent className="pt-6"><ScriptSkeleton /></CardContent>
            </Card>
          ) : displayScript ? (
            <>
              {/* Title Options */}
              {Array.isArray(displayScript.titles) && displayScript.titles.length > 0 && (
                <Card className="border border-border shadow-none">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-serif font-bold tracking-tight">标题备选</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {displayScript.titles.map((t, idx) => (
                      <button
                        key={idx}
                        onClick={() => setSelectedTitleIndex(idx)}
                        className={cn(
                          'w-full text-left p-3 border transition-colors flex items-center justify-between',
                          idx === selectedTitleIndex
                            ? 'border-foreground bg-secondary'
                            : 'border-border hover:border-foreground/30'
                        )}
                      >
                        <div>
                          <span className="text-sm font-medium font-sans">{t.text}</span>
                        </div>
                        <Badge variant="outline" className="text-xs ml-2 flex-shrink-0">{t.style}</Badge>
                      </button>
                    ))}
                  </CardContent>
                </Card>
              )}

              {/* Script Sections */}
              <Card className="border border-border shadow-none">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-serif font-bold tracking-tight">脚本编辑器</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div>
                    <Label className="text-xs uppercase tracking-wider text-muted-foreground font-medium mb-2 block">开场白</Label>
                    <Textarea
                      value={displayScript.script?.opening ?? ''}
                      onChange={(e) => updateScriptField('opening', e.target.value)}
                      rows={4}
                      className="font-sans text-sm leading-relaxed resize-none"
                    />
                  </div>
                  <Separator />
                  <div>
                    <Label className="text-xs uppercase tracking-wider text-muted-foreground font-medium mb-2 block">正文</Label>
                    <Textarea
                      value={displayScript.script?.body ?? ''}
                      onChange={(e) => updateScriptField('body', e.target.value)}
                      rows={10}
                      className="font-sans text-sm leading-relaxed resize-none"
                    />
                  </div>
                  <Separator />
                  <div>
                    <Label className="text-xs uppercase tracking-wider text-muted-foreground font-medium mb-2 block">结尾引导</Label>
                    <Textarea
                      value={displayScript.script?.closing ?? ''}
                      onChange={(e) => updateScriptField('closing', e.target.value)}
                      rows={4}
                      className="font-sans text-sm leading-relaxed resize-none"
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Description */}
              <Card className="border border-border shadow-none">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-serif font-bold tracking-tight">描述文案</CardTitle>
                </CardHeader>
                <CardContent>
                  <Textarea
                    value={displayScript.description ?? ''}
                    onChange={(e) => updateDescription(e.target.value)}
                    rows={4}
                    className="font-sans text-sm leading-relaxed resize-none"
                  />
                </CardContent>
              </Card>

              {/* Tags */}
              <Card className="border border-border shadow-none">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-serif font-bold tracking-tight">推荐标签</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-wrap gap-2 mb-3">
                    {Array.isArray(displayScript.tags) && displayScript.tags.map((tag, idx) => (
                      <Badge key={idx} variant="secondary" className="px-3 py-1 text-sm font-sans flex items-center gap-1.5">
                        #{tag}
                        {script && (
                          <button onClick={() => removeTag(tag)} className="hover:text-destructive transition-colors"><FiX size={10} /></button>
                        )}
                      </Badge>
                    ))}
                  </div>
                  {script && (
                    <div className="flex gap-2">
                      <Input
                        placeholder="添加自定义标签"
                        value={newTag}
                        onChange={(e) => setNewTag(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && addTag()}
                        className="flex-1 font-sans text-sm"
                      />
                      <Button variant="outline" size="sm" onClick={addTag}>
                        <FiPlus size={12} />
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Action Bar */}
              <div className="flex flex-wrap gap-3">
                <Button onClick={() => setShowScheduleDialog(true)} className="gap-2">
                  <FiCalendar size={14} />
                  安排发布
                </Button>
                <Button variant="outline" onClick={handleGeneratePublishPackage} disabled={publishLoading} className="gap-2">
                  {publishLoading ? <FiLoader size={14} className="animate-spin" /> : <FiCheck size={14} />}
                  生成发布包
                </Button>
              </div>

              {/* Publish Result */}
              {publishResult && (
                <Card className="border border-border shadow-none">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-serif font-bold tracking-tight">发布包预览</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <Label className="text-xs text-muted-foreground">最终标题</Label>
                      <p className="text-sm font-medium font-sans">{publishResult.final_title}</p>
                    </div>
                    {publishResult.formatted_script && (
                      <div>
                        <Label className="text-xs text-muted-foreground">格式化脚本</Label>
                        {renderMarkdown(publishResult.formatted_script)}
                      </div>
                    )}
                    {publishResult.publish_description && (
                      <div>
                        <Label className="text-xs text-muted-foreground">发布描述</Label>
                        <p className="text-sm font-sans leading-relaxed">{publishResult.publish_description}</p>
                      </div>
                    )}
                    {Array.isArray(publishResult.final_tags) && publishResult.final_tags.length > 0 && (
                      <div>
                        <Label className="text-xs text-muted-foreground">最终标签</Label>
                        <div className="flex flex-wrap gap-1.5 mt-1">
                          {publishResult.final_tags.map((tag, i) => (
                            <Badge key={i} variant="secondary" className="text-xs font-sans">#{tag}</Badge>
                          ))}
                        </div>
                      </div>
                    )}
                    {Array.isArray(publishResult.checklist) && publishResult.checklist.length > 0 && (
                      <div>
                        <Label className="text-xs text-muted-foreground">发布清单</Label>
                        <ul className="mt-1 space-y-1">
                          {publishResult.checklist.map((item, i) => (
                            <li key={i} className="flex items-start gap-2 text-sm font-sans">
                              <FiCheck size={14} className="text-green-600 mt-0.5 flex-shrink-0" />
                              {item}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {publishResult.content_summary && (
                      <div>
                        <Label className="text-xs text-muted-foreground">内容摘要</Label>
                        {renderMarkdown(publishResult.content_summary)}
                      </div>
                    )}
                    {publishResult.publish_status && (
                      <div>
                        <Label className="text-xs text-muted-foreground">发布状态</Label>
                        <Badge variant="outline" className="text-xs mt-1">{publishResult.publish_status}</Badge>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}
            </>
          ) : (
            <Card className="border border-border shadow-none">
              <CardContent className="py-16 text-center">
                <FiEdit size={32} className="mx-auto text-muted-foreground/30 mb-4" />
                <p className="text-muted-foreground font-sans">点击"生成文案"按钮以创建视频文案</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Schedule Dialog */}
      <Dialog open={showScheduleDialog} onOpenChange={setShowScheduleDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-serif tracking-tight">安排发布时间</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <Label className="text-sm font-sans mb-2 block">发布日期</Label>
              <Input
                type="date"
                value={scheduleDate}
                onChange={(e) => setScheduleDate(e.target.value)}
                className="font-sans"
              />
            </div>
            <div>
              <Label className="text-sm font-sans mb-2 block">发布时间</Label>
              <Input
                type="time"
                value={scheduleTime}
                onChange={(e) => setScheduleTime(e.target.value)}
                className="font-sans"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowScheduleDialog(false)}>取消</Button>
            <Button onClick={handleSchedulePublish} disabled={!scheduleDate}>确认排期</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

// ============================================================================
// SCREEN 3: PUBLISH CALENDAR
// ============================================================================

function CalendarScreen({
  contentQueue,
  showSampleData,
}: {
  contentQueue: ContentItem[]
  showSampleData: boolean
}) {
  const [currentMonth, setCurrentMonth] = useState(() => {
    const now = new Date()
    return { year: now.getFullYear(), month: now.getMonth() }
  })
  const [selectedDay, setSelectedDay] = useState<number | null>(null)
  const [scheduleActive, setScheduleActive] = useState(false)
  const [scheduleLoading, setScheduleLoading] = useState(false)
  const [scheduleMsg, setScheduleMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [scheduleId, setScheduleId] = useState(SCHEDULE_ID)

  const displayContent = showSampleData && contentQueue.length === 0 ? SAMPLE_CONTENT : contentQueue

  // Load schedule status on mount
  useEffect(() => {
    const loadScheduleStatus = async () => {
      try {
        const result = await listSchedules()
        if (result.success && Array.isArray(result.schedules)) {
          const found = result.schedules.find((s) => s.id === scheduleId)
          if (found) {
            setScheduleActive(found.is_active)
          }
        }
      } catch {
        // silently fail
      }
    }
    loadScheduleStatus()
  }, [scheduleId])

  useEffect(() => {
    if (scheduleMsg?.type === 'success') {
      const t = setTimeout(() => setScheduleMsg(null), 3000)
      return () => clearTimeout(t)
    }
  }, [scheduleMsg])

  const handleToggleSchedule = async () => {
    setScheduleLoading(true)
    setScheduleMsg(null)
    try {
      if (scheduleActive) {
        const result = await pauseSchedule(scheduleId)
        if (result.success) {
          setScheduleMsg({ type: 'success', text: '发布计划已暂停' })
        } else {
          setScheduleMsg({ type: 'error', text: result?.error ?? '操作失败' })
        }
      } else {
        const result = await resumeSchedule(scheduleId)
        if (result.success) {
          setScheduleMsg({ type: 'success', text: '发布计划已激活' })
        } else {
          setScheduleMsg({ type: 'error', text: result?.error ?? '操作失败' })
        }
      }
      // Refresh schedule list
      const refreshResult = await listSchedules()
      if (refreshResult.success && Array.isArray(refreshResult.schedules)) {
        const found = refreshResult.schedules.find((s) => s.id === scheduleId)
        if (found) {
          setScheduleActive(found.is_active)
        }
      }
    } catch {
      setScheduleMsg({ type: 'error', text: '网络错误' })
    } finally {
      setScheduleLoading(false)
    }
  }

  // Calendar helpers
  const daysInMonth = new Date(currentMonth.year, currentMonth.month + 1, 0).getDate()
  const firstDayOfMonth = new Date(currentMonth.year, currentMonth.month, 1).getDay()
  const monthNames = ['一月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月']
  const dayNames = ['日', '一', '二', '三', '四', '五', '六']

  const getContentForDay = (day: number) => {
    return displayContent.filter((item) => {
      const dateStr = item.scheduledAt ?? item.createdAt
      if (!dateStr) return false
      try {
        const d = new Date(dateStr)
        return d.getFullYear() === currentMonth.year && d.getMonth() === currentMonth.month && d.getDate() === day
      } catch {
        return false
      }
    })
  }

  const prevMonth = () => {
    setCurrentMonth((prev) => {
      if (prev.month === 0) return { year: prev.year - 1, month: 11 }
      return { ...prev, month: prev.month - 1 }
    })
    setSelectedDay(null)
  }

  const nextMonth = () => {
    setCurrentMonth((prev) => {
      if (prev.month === 11) return { year: prev.year + 1, month: 0 }
      return { ...prev, month: prev.month + 1 }
    })
    setSelectedDay(null)
  }

  const selectedDayContent = selectedDay ? getContentForDay(selectedDay) : []

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-serif text-2xl font-bold tracking-tight text-foreground">发布日历</h2>
        <p className="text-sm text-muted-foreground mt-1 font-sans">查看和管理内容发布排期</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Calendar */}
        <div className="lg:col-span-2">
          <Card className="border border-border shadow-none">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <Button variant="ghost" size="sm" onClick={prevMonth}><FiChevronLeft size={16} /></Button>
                <CardTitle className="text-base font-serif font-bold tracking-tight">
                  {currentMonth.year}年 {monthNames[currentMonth.month]}
                </CardTitle>
                <Button variant="ghost" size="sm" onClick={nextMonth}><FiChevronRight size={16} /></Button>
              </div>
            </CardHeader>
            <CardContent>
              {/* Day headers */}
              <div className="grid grid-cols-7 mb-2">
                {dayNames.map((d) => (
                  <div key={d} className="text-center text-xs text-muted-foreground font-medium py-2">{d}</div>
                ))}
              </div>
              {/* Day grid */}
              <div className="grid grid-cols-7">
                {/* Empty cells for offset */}
                {Array.from({ length: firstDayOfMonth }).map((_, i) => (
                  <div key={`empty-${i}`} className="h-16 border border-border/50" />
                ))}
                {/* Day cells */}
                {Array.from({ length: daysInMonth }).map((_, i) => {
                  const day = i + 1
                  const dayContent = getContentForDay(day)
                  const isSelected = selectedDay === day
                  return (
                    <button
                      key={day}
                      onClick={() => setSelectedDay(day)}
                      className={cn(
                        'h-16 border border-border/50 p-1 text-left transition-colors relative',
                        isSelected ? 'bg-secondary border-foreground' : 'hover:bg-secondary/50',
                        dayContent.length > 0 ? '' : ''
                      )}
                    >
                      <span className="text-xs font-medium">{day}</span>
                      {dayContent.length > 0 && (
                        <div className="flex gap-0.5 mt-1 flex-wrap">
                          {dayContent.map((c, ci) => (
                            <div
                              key={ci}
                              className={cn(
                                'w-1.5 h-1.5',
                                c.status === 'published' ? 'bg-green-500' : c.status === 'scheduled' ? 'bg-blue-500' : 'bg-muted-foreground/40'
                              )}
                            />
                          ))}
                        </div>
                      )}
                    </button>
                  )
                })}
              </div>

              {/* Legend */}
              <div className="flex items-center gap-4 mt-4 text-xs text-muted-foreground">
                <div className="flex items-center gap-1.5"><div className="w-2 h-2 bg-green-500" />已发布</div>
                <div className="flex items-center gap-1.5"><div className="w-2 h-2 bg-blue-500" />已排期</div>
                <div className="flex items-center gap-1.5"><div className="w-2 h-2 bg-muted-foreground/40" />草稿</div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Side Panel */}
        <div className="space-y-6">
          {/* Selected day details */}
          <Card className="border border-border shadow-none">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-serif font-bold tracking-tight">
                {selectedDay ? `${currentMonth.month + 1}月${selectedDay}日 内容` : '选择日期查看详情'}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {selectedDay && selectedDayContent.length > 0 ? (
                <div className="space-y-3">
                  {selectedDayContent.map((item) => (
                    <div key={item.id} className="border border-border p-3 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium font-sans truncate">{item.title}</span>
                        {getStatusBadge(item.status)}
                      </div>
                      {item.scheduledAt && (
                        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                          <FiClock size={10} />
                          {formatDateStr(item.scheduledAt)}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground font-sans py-4 text-center">
                  {selectedDay ? '当日没有排期内容' : '点击日历上的日期查看详情'}
                </p>
              )}
            </CardContent>
          </Card>

          {/* Schedule Management */}
          <Card className="border border-border shadow-none">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-serif font-bold tracking-tight">发布计划管理</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className={cn('w-2 h-2', scheduleActive ? 'bg-green-500' : 'bg-muted-foreground/40')} />
                  <span className="text-sm font-sans font-medium">{scheduleActive ? '运行中' : '已暂停'}</span>
                </div>
                <Button
                  variant={scheduleActive ? 'outline' : 'default'}
                  size="sm"
                  onClick={handleToggleSchedule}
                  disabled={scheduleLoading}
                  className="gap-1.5"
                >
                  {scheduleLoading ? (
                    <FiLoader size={12} className="animate-spin" />
                  ) : scheduleActive ? (
                    <FiPause size={12} />
                  ) : (
                    <FiPlay size={12} />
                  )}
                  {scheduleActive ? '暂停计划' : '激活计划'}
                </Button>
              </div>

              <Separator />

              <div className="space-y-2 text-sm font-sans">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">执行频率</span>
                  <span className="font-medium">{cronToHuman('0 9 * * *')}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">时区</span>
                  <span className="font-medium">Asia/Shanghai</span>
                </div>
              </div>

              {scheduleMsg && (
                <div className={cn('flex items-center gap-2 text-xs', scheduleMsg.type === 'success' ? 'text-green-600' : 'text-red-600')}>
                  {scheduleMsg.type === 'success' ? <FiCheck size={12} /> : <FiAlertCircle size={12} />}
                  {scheduleMsg.text}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}

// ============================================================================
// SCREEN 4: CONTENT LIBRARY
// ============================================================================

function LibraryScreen({
  contentQueue,
  setContentQueue,
  setSelectedIdea,
  setActiveScreen,
  showSampleData,
}: {
  contentQueue: ContentItem[]
  setContentQueue: React.Dispatch<React.SetStateAction<ContentItem[]>>
  setSelectedIdea: React.Dispatch<React.SetStateAction<IdeaItem | null>>
  setActiveScreen: (s: 'workshop' | 'editor' | 'calendar' | 'library') => void
  showSampleData: boolean
}) {
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')

  const displayContent = showSampleData && contentQueue.length === 0 ? SAMPLE_CONTENT : contentQueue

  const filteredContent = displayContent.filter((item) => {
    const matchesSearch = !searchQuery || (item.title ?? '').toLowerCase().includes(searchQuery.toLowerCase())
    const matchesStatus = statusFilter === 'all' || item.status === statusFilter
    return matchesSearch && matchesStatus
  })

  const handleReuse = (item: ContentItem) => {
    setSelectedIdea(item.idea)
    setActiveScreen('workshop')
  }

  const handleDelete = (id: string) => {
    setContentQueue((prev) => prev.filter((c) => c.id !== id))
  }

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-serif text-2xl font-bold tracking-tight text-foreground">内容库</h2>
        <p className="text-sm text-muted-foreground mt-1 font-sans">管理已创建的视频内容和排期</p>
      </div>

      {/* Search and Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <FiSearch size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="搜索标题..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 font-sans"
          />
        </div>
        <Select value={statusFilter} onValueChange={(val) => setStatusFilter(val)}>
          <SelectTrigger className="w-40 font-sans">
            <SelectValue placeholder="状态筛选" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">全部状态</SelectItem>
            <SelectItem value="draft">草稿</SelectItem>
            <SelectItem value="scheduled">已排期</SelectItem>
            <SelectItem value="published">已发布</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Content List */}
      {filteredContent.length > 0 ? (
        <Card className="border border-border shadow-none overflow-hidden">
          <div className="divide-y divide-border">
            {filteredContent.map((item) => (
              <div key={item.id} className="p-4 flex items-center justify-between gap-4 hover:bg-secondary/50 transition-colors">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3">
                    <h4 className="text-sm font-medium font-sans truncate">{item.title}</h4>
                    {getStatusBadge(item.status)}
                  </div>
                  <div className="flex items-center gap-4 mt-1.5 text-xs text-muted-foreground">
                    <span>创建：{formatDateStr(item.createdAt)}</span>
                    {item.scheduledAt && <span>排期：{formatDateStr(item.scheduledAt)}</span>}
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <Button variant="ghost" size="sm" onClick={() => handleReuse(item)} title="复用创意" className="h-8 w-8 p-0">
                    <FiCopy size={14} />
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => handleDelete(item.id)} title="删除" className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive">
                    <FiTrash2 size={14} />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      ) : (
        <Card className="border border-border shadow-none">
          <CardContent className="py-16 text-center">
            <FiArchive size={32} className="mx-auto text-muted-foreground/30 mb-4" />
            <p className="text-muted-foreground font-sans mb-4">还没有内容，去创意工作台开始创作吧</p>
            <Button variant="outline" onClick={() => setActiveScreen('workshop')} className="gap-2">
              <FiZap size={14} />
              前往创意工作台
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Stats */}
      {displayContent.length > 0 && (
        <div className="grid grid-cols-3 gap-4">
          <Card className="border border-border shadow-none">
            <CardContent className="pt-4 pb-4 text-center">
              <div className="text-2xl font-bold font-serif">{displayContent.filter((c) => c.status === 'draft').length}</div>
              <div className="text-xs text-muted-foreground mt-1">草稿</div>
            </CardContent>
          </Card>
          <Card className="border border-border shadow-none">
            <CardContent className="pt-4 pb-4 text-center">
              <div className="text-2xl font-bold font-serif">{displayContent.filter((c) => c.status === 'scheduled').length}</div>
              <div className="text-xs text-muted-foreground mt-1">已排期</div>
            </CardContent>
          </Card>
          <Card className="border border-border shadow-none">
            <CardContent className="pt-4 pb-4 text-center">
              <div className="text-2xl font-bold font-serif">{displayContent.filter((c) => c.status === 'published').length}</div>
              <div className="text-xs text-muted-foreground mt-1">已发布</div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}

// ============================================================================
// MAIN PAGE
// ============================================================================

export default function Page() {
  // Navigation
  const [activeScreen, setActiveScreen] = useState<'workshop' | 'editor' | 'calendar' | 'library'>('workshop')

  // Sample data toggle
  const [showSampleData, setShowSampleData] = useState(false)

  // Agent activity
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  // Domain tags
  const [domains, setDomains] = useState<string[]>(['科技', '生活'])

  // Ideas
  const [ideas, setIdeas] = useState<IdeaItem[]>([])
  const [selectedIdea, setSelectedIdea] = useState<IdeaItem | null>(null)
  const [ideasLoading, setIdeasLoading] = useState(false)
  const [domainSummary, setDomainSummary] = useState('')
  const [trendInsights, setTrendInsights] = useState('')
  const [workshopStatus, setWorkshopStatus] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // Script
  const [script, setScript] = useState<ScriptData | null>(null)
  const [scriptLoading, setScriptLoading] = useState(false)
  const [selectedTitleIndex, setSelectedTitleIndex] = useState(0)

  // Content queue
  const [contentQueue, setContentQueue] = useState<ContentItem[]>([])

  // Favorites
  const [favorites, setFavorites] = useState<IdeaItem[]>([])

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground">
        <Sidebar
          activeScreen={activeScreen}
          setActiveScreen={setActiveScreen}
          activeAgentId={activeAgentId}
        />

        {/* Main Content */}
        <div className="ml-64">
          {/* Top Bar */}
          <div className="border-b border-border bg-card px-8 py-4 flex items-center justify-between sticky top-0 z-30">
            <div>
              <h1 className="font-serif text-lg font-bold tracking-tight">
                {activeScreen === 'workshop' && '创意工作台'}
                {activeScreen === 'editor' && '文案编辑'}
                {activeScreen === 'calendar' && '发布日历'}
                {activeScreen === 'library' && '内容库'}
              </h1>
            </div>
            <div className="flex items-center gap-3">
              <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground font-sans">Sample Data</Label>
              <Switch
                id="sample-toggle"
                checked={showSampleData}
                onCheckedChange={setShowSampleData}
              />
            </div>
          </div>

          {/* Screen Content */}
          <div className="p-8 max-w-6xl">
            {activeScreen === 'workshop' && (
              <WorkshopScreen
                domains={domains}
                setDomains={setDomains}
                ideas={ideas}
                setIdeas={setIdeas}
                ideasLoading={ideasLoading}
                setIdeasLoading={setIdeasLoading}
                selectedIdea={selectedIdea}
                setSelectedIdea={setSelectedIdea}
                favorites={favorites}
                setFavorites={setFavorites}
                setActiveScreen={setActiveScreen}
                setActiveAgentId={setActiveAgentId}
                showSampleData={showSampleData}
                domainSummary={domainSummary}
                setDomainSummary={setDomainSummary}
                trendInsights={trendInsights}
                setTrendInsights={setTrendInsights}
                statusMessage={workshopStatus}
                setStatusMessage={setWorkshopStatus}
              />
            )}
            {activeScreen === 'editor' && (
              <EditorScreen
                selectedIdea={selectedIdea}
                script={script}
                setScript={setScript}
                scriptLoading={scriptLoading}
                setScriptLoading={setScriptLoading}
                selectedTitleIndex={selectedTitleIndex}
                setSelectedTitleIndex={setSelectedTitleIndex}
                setActiveAgentId={setActiveAgentId}
                contentQueue={contentQueue}
                setContentQueue={setContentQueue}
                showSampleData={showSampleData}
                setActiveScreen={setActiveScreen}
              />
            )}
            {activeScreen === 'calendar' && (
              <CalendarScreen
                contentQueue={contentQueue}
                showSampleData={showSampleData}
              />
            )}
            {activeScreen === 'library' && (
              <LibraryScreen
                contentQueue={contentQueue}
                setContentQueue={setContentQueue}
                setSelectedIdea={setSelectedIdea}
                setActiveScreen={setActiveScreen}
                showSampleData={showSampleData}
              />
            )}
          </div>
        </div>
      </div>
    </ErrorBoundary>
  )
}
