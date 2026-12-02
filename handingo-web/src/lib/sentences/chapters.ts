import type { SentenceScene } from './library'
import themedData from './themed-chapters.json'
import dialogueExtras from './themed-dialogue-extras.json'

type SentenceUnit = SentenceScene & {
  questions: Array<SentenceScene['questions'][number] & { prompt: string }>
}

export type DialogueOverview = {
  dialogueId?: string
  file: string
  durationLabel: string
  title: string
  prompt: string
  options: string[]
  answer: string
  explanation: string
}

export type SentenceChapter = {
  id: string
  mainUnitId: string
  order: number
  title: string
  description: string
  units: SentenceUnit[]
  advanced: DialogueOverview
  advancedAlternatives?: DialogueOverview[]
  coveredScenes: string[]
  coveredDialogues: string[]
}

export const sentenceChapters: SentenceChapter[] = [
  {
    id: 'hospital',
    mainUnitId: 'theme-hospital',
    order: -100,
    title: '医院',
    description: '从进医院挂号，到描述疼痛、听懂检查和取药安排。',
    coveredScenes: ['hospital', 'doctor-dialogue'],
    coveredDialogues: ['hospital', 'hospital-registration', 'hospital-cold'],
    units: [
      {
        id: 'registration',
        title: '挂号和排队',
        source: 'intermediate',
        preparation: ['排队', '挂号', '普通', '专家'],
        wordNotes: {
          普通: { meaning: '在这节课里，用「普通」区分普通门诊和专家门诊。' },
          专家: { meaning: '在这节课里，「专家」指专家门诊的医生。' },
        },
        questions: [
          {
            file: 'hospital-chapter-queue.mp4', start: 374.35, part: 1,
            prompt: '病人在问什么？',
            options: ['取药要等多久？', '在哪里排队挂号？', '要去哪一层检查？'],
            answers: ['在哪里排队挂号？'],
            translation: '你好！请问挂号在哪里排队？',
            explanation: '病人想找到办理挂号的队伍。重播时，可以先认出「排队」和「挂号」。',
            words: ['排队', '挂号'],
          },
          {
            file: 'hospital-01.mp4', start: 302.95, part: 1,
            prompt: '工作人员想确认什么？',
            options: ['病人有没有预约检查', '病人要不要量体温', '病人想挂普通号还是专家号'],
            answers: ['病人想挂普通号还是专家号'],
            translation: '您是挂普通号还是专家号？',
            explanation: '工作人员给出了两种门诊号，让病人选一种。重播时留意「普通」和「专家」这两个线索。',
            words: ['挂号', '普通', '专家'],
          },
        ],
      },
      {
        id: 'consultation',
        title: '描述疼痛与检查',
        source: 'zheng',
        preparation: ['疼痛', '一直', '偶尔', '躺', '检查'],
        wordNotes: {
          一直: { meaning: '在这段问诊里，指疼痛持续存在。' },
          偶尔: { meaning: '指有时候才发生。这段对话用它来询问疼痛出现的频率。' },
        },
        questions: [
          {
            file: 'doctor-dialogue-01.mp4', start: 15.45, part: 27,
            prompt: '医生想了解疼痛的哪一方面？',
            options: ['疼痛是持续的，还是偶尔出现？', '是肚子疼，还是头疼？', '昨天开始疼，还是今天开始疼？'],
            answers: ['疼痛是持续的，还是偶尔出现？'],
            translation: '是一直痛吗？还是有时候痛？',
            explanation: '医生在区分两种情况：疼痛一直存在，或者有一段时间不痛、过会儿又痛。',
            words: ['疼痛', '一直', '偶尔'],
          },
          {
            file: 'hospital-chapter-exam.mp4', start: 26.2, part: 27,
            prompt: '医生请病人做什么？',
            options: ['坐起来喝点水', '躺到床上接受检查', '到门外等候叫号'],
            answers: ['躺到床上接受检查'],
            translation: '好的，请躺在那张床上，我给你检查一下。',
            explanation: '医生先指示病人躺下，再说明自己要做检查。重播时留意医生指向床的动作。',
            words: ['躺', '检查'],
          },
        ],
      },
      {
        id: 'treatment',
        title: '治疗与取药',
        source: 'intermediate',
        preparation: ['打针', '输液', '钱', '药'],
        wordNotes: {
          打针: { lookup: '注射', meaning: '这里指通过针头注射药物。' },
          交费: { meaning: '支付这次就诊的费用。', related: ['付', '钱'] },
          取药: { meaning: '领取医生开好的药。', related: ['取', '药'] },
        },
        questions: [
          {
            file: 'hospital-03.mp4', start: 327.993, part: 1,
            prompt: '病人在确认什么？',
            options: ['自己是否需要留院观察', '自己是否需要空腹检查', '自己是否需要打针或输液'],
            answers: ['自己是否需要打针或输液'],
            translation: '我需要打针、输液吗？',
            explanation: '病人用问句确认接下来的治疗方式。认出「打针」和「输液」，就能抓到这句的重点。',
            words: ['打针', '输液'],
          },
          {
            file: 'hospital-04.mp4', start: 356.993, part: 1,
            prompt: '医生交代了什么？',
            options: ['交完费再去取药', '取完药再去交费', '交完费回诊室检查'],
            answers: ['交完费再去取药'],
            translation: '先交费，然后去取药。',
            explanation: '医生给了两件事和它们的顺序。第一件是交费，第二件才是取药。',
            words: ['交费', '取药'],
          },
        ],
      },
    ],
    advanced: {
      file: 'hospital-chapter-full.mp4',
      durationLabel: '约 1 分钟',
      title: '门诊问诊',
      prompt: '这段对话主要在说什么？',
      options: ['病人问去哪里挂号和交费', '医生了解病人哪里疼，并安排检查', '医生教病人饭后怎么吃药'],
      answer: '医生了解病人哪里疼，并安排检查',
      explanation: '病人来问诊，医生先问肚子疼了多久、什么时候更疼，再安排检查并交代注意事项。',
    },
    advancedAlternatives: dialogueExtras.hospital,
  },
  ...themedData as SentenceChapter[],
]

export function getSentenceChapter(id: string) {
  return sentenceChapters.find((chapter) => chapter.id === id)
}

export function mainChapterHref(chapter: SentenceChapter) {
  return `/#unit-${chapter.mainUnitId}`
}

export function mainChapterLessonId(chapter: SentenceChapter, unitId: string) {
  return `${chapter.mainUnitId}-${unitId}`
}

export function mainChapterSentenceId(lessonId: string, file: string) {
  return `${lessonId}-sentence-${file}`
}
