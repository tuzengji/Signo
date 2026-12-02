import type { SentenceDialogue } from './library'
import catalogue from './dialogue-catalog.json'

export const sentenceDialogues: SentenceDialogue[] = [
  {
    sceneId: 'hospital',
    title: '医院 · 门诊问诊',
    source: 'zheng',
    part: 27,
    wordNotes: {
      肚子: { lookup: '腹', meaning: '这里指腹部。' },
      不舒服: { meaning: '这里指身体感觉不适。医生用「哪里不舒服」让病人先指出部位。', related: ['哪里', '疼痛'] },
      病情: { meaning: '生病后的情况，例如症状和严重程度。', related: ['病', '严重'] },
    },
    segments: [
      {
        file: 'clinic-dialogue-01.mp4', start: 0,
        prompt: '病人最先描述了什么症状？',
        options: ['半夜发烧', '肚子特别痛，已经痛了好几天', '头痛了一天'],
        answers: ['肚子特别痛，已经痛了好几天'],
        explanation: '医生先问哪里不舒服。病人说明疼痛部位和持续时间，医生接着追问具体天数。',
        words: ['哪里', '不舒服', '肚子', '疼痛'],
        lines: [
          { speaker: '医生', text: '你好，你哪里不舒服？', tip: '打完招呼后，用「哪里」询问身体不适的部位。', from: 0, to: 2.833 },
          { speaker: '病人', text: '我肚子特别痛，痛了好几天了。', tip: '留意病人怎么表达疼痛的部位、程度和持续时间。', from: 2.833, to: 7.933 },
          { speaker: '医生', text: '记得到底是几天吗？', tip: '这里的「几天」在追问疼了多久。', from: 7.933, to: 10.233 },
        ],
      },
      {
        file: 'clinic-dialogue-02.mp4', start: 10.233,
        prompt: '病人说什么时候痛得特别厉害？',
        options: ['刚起床时', '吃过饭之后', '半夜'],
        answers: ['半夜'],
        explanation: '病人说疼痛从大前天开始。吃过饭会好一些，饿了会痛，半夜尤其痛。',
        words: ['开始', '一直', '偶尔', '饿', '半夜'],
        lines: [
          { speaker: '病人', text: '嗯，我想起来了，是大前天开始的，有三四天了。', tip: '「大前天」给出开始的时间，「三四天」说明大概持续了多久。', from: 0, to: 5.2 },
          { speaker: '医生', text: '是一直痛，还是有时候痛？', tip: '这是个选择问句。留意「一直」和「有时候」表达的频率。', from: 5.2, to: 8.933 },
          { speaker: '病人', text: '吃过饭之后会好点，饿了就痛，半夜痛得特别厉害。', tip: '同一句里比较了吃过饭、饿了和半夜三个时间或状态。', from: 8.933, to: 15.967 },
        ],
      },
      {
        file: 'clinic-dialogue-03.mp4', start: 26.2,
        prompt: '医生还提到了哪两项检查？',
        options: ['抽血和做B超', '测体温和量血压', '拍X光和测视力'],
        answers: ['抽血和做B超'],
        explanation: '医生先让病人躺下检查。检查后提到疼痛在胃部，还需要抽血和做B超。',
        words: ['躺', '检查', '胃', '抽血', 'B超'],
        lines: [
          { speaker: '医生', text: '好的，请躺在那张床上，我给你检查一下。', tip: '留意医生怎么指向床的位置，再示意病人躺下。', from: 0, to: 4.067 },
          { speaker: '病人', text: '好。', tip: '这是对上一句指示的简短回应，表示同意。', from: 4.067, to: 6.433 },
          { speaker: '医生', text: '检查完了，痛的部位是胃，还需要抽血并做个B超。', tip: '先说已经做完的事，再用「还需要」引出后续两项检查。', from: 6.433, to: 13.633 },
        ],
      },
      {
        file: 'clinic-dialogue-04.mp4', start: 39.833,
        prompt: '医生怎样回答病人对病情的担心？',
        options: ['病情严重，必须马上住院', '目前不算严重，但要尽快治疗', '已经好了，可以不用治疗'],
        answers: ['目前不算严重，但要尽快治疗'],
        explanation: '病人担心病情严重、需要住院。医生说目前看来不算严重，同时强调治疗不能拖延。',
        words: ['病情', '严重', '住院', '治疗'],
        lines: [
          { speaker: '病人', text: '我的病情很严重吗？要住院吗？', tip: '两个连着的问题，先问严重程度，再问是否需要住院。', from: 0, to: 4.967 },
          { speaker: '医生', text: '目前看来不算严重，但是要尽快治疗，不能拖延。', tip: '「但是」后面的提醒是这句的重点。', from: 4.967, to: 11.967 },
        ],
      },
      {
        file: 'clinic-dialogue-05.mp4', start: 51.80,
        prompt: '医生最后提醒了什么？',
        options: ['改天再来挂号', '马上做B超', '饮食清淡、多休息，别抽烟喝酒'],
        answers: ['饮食清淡、多休息，别抽烟喝酒'],
        explanation: '医生把饮食、休息和需要避免的事依次交代。病人表示同意并道谢。',
        words: ['清淡', '休息', '谢谢'],
        lines: [
          { speaker: '医生', text: '平时饮食清淡，多休息，不要抽烟喝酒。', tip: '把「多休息」和「不要抽烟喝酒」放在一起看，体会建议与禁止的区别。', from: 0, to: 5.433 },
          { speaker: '病人', text: '好的，谢谢您。', tip: '先表示明白，再道谢，结束这段对话。', from: 5.433, to: 8.533 },
        ],
      },
    ],
  },
  ...catalogue,
]
