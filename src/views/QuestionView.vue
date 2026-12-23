<template>
  <div class="question-container">

    <!-- Question Header -->
    <div class="question-header">
      <el-menu :default-active="menuData.activeIndex" mode="horizontal" :ellipsis="false" @select="handleSelectMenu">
        <el-menu-item index='1'>{{ problemDetailResponse.title }}</el-menu-item>
        <el-menu-item index='2'>Submission history</el-menu-item>
      </el-menu>
    </div>

    <!-- Question Body -->
    <div class="question-body">
      <el-container>
        <!-- Question Body Aside 1 -->
        <el-aside class="question-body-aside" width="500px" v-if="menuData.activeIndex == '1'">
          <el-scrollbar>
            <div class="question-body-problem-description">
              <div class="question-body-problem-description-title">Problem Description</div>
              <div class="question-body-problem-description-content">
                {{ problemDetailResponse.description }}
              </div>
            </div>
            <div class="question-body-restrictions">
              <div class="question-body-restrictions-title">Restrictions</div>
              <div class="question-body-restrictions-content">
                {{ problemDetailResponse.restriction }}
              </div>
            </div>
            <div class="question-body-input-output-example">
              <div class="question-body-input-output-example-title">Input/Output Example</div>
              <div class="question-body-input-output-example-content">
                {{ problemDetailResponse.inputOutputExample }}
              </div>
            </div>
          </el-scrollbar>
        </el-aside>
        <!-- Question Body Aside 2 -->
        <el-aside class="question-body-aside" width="500px" v-if="menuData.activeIndex == '2'">
          <el-scrollbar>
            <div class="question-body-problem-submit">
              <div class="question-body-problem-submit-refresh">
                <el-icon class="question-body-problem-submit-refresh-icon" @click="handleProblemAnswerSubmitsRefresh()" color="#3977b8"><Refresh /></el-icon>
              </div>
              <el-table empty-text="No submission history found" @row-click="handleShowCode" :data="problemAnswerSubmitResponse.list" :header-cell-style="{ background: '#3977b8', color: '#FAFCFF', cursor: 'default' }" border style="cursor: pointer;" >
                <el-table-column prop="submitDate" label="Submit Date" width="120" align="center" :formatter="formatDate" />
                <el-table-column prop="language" label="Language" width="120" align="center" :formatter="formatLanguage" />
                <el-table-column prop="status" label="Success status" align="center" />
              </el-table>
            </div>
          </el-scrollbar>
        </el-aside>
        <el-container>

          <!-- Question Body Main -->
          <el-main class="question-body-main">
            <el-scrollbar>
              <div class="question-editor-container">
                <el-alert v-if="codeDoc?.conflict != null" class="question-code-conflict" data-test="code-conflict" type="warning" :closable="false" title="서버에 저장된 코드와 지금 코드가 다릅니다.">
                  <p>쓸 코드를 고를 때까지 자동 저장과 실행을 멈춥니다. 고르지 않은 코드는 사라집니다.</p>
                  <el-button size="small" @click="handleShowCode({ code: codeDoc.conflict })">서버 코드 보기</el-button>
                  <el-button size="small" @click="handleUseMyCode()">내 코드 쓰기</el-button>
                  <el-button size="small" @click="handleUseServerCode()">서버 코드 쓰기</el-button>
                </el-alert>
                <div class="question-editor-main">
                  <CodeEditor
                    theme="intellij-light"
                    width="100%"
                    height="340px"
                    :line-nums="true"
                    :autofocus="true"
                    border-radius="0px"
                    :languages="[['PYTHON', 'Python'], ['JAVA', 'Java']]"
                    :read-only="!codeDoc?.ready"
                    v-model="code"
                    @lang="handleChangeLanguage"
                  />
                </div>
                <div class="question-editor-answer">
                  <RunResult ref="runResult" :state="runState" />
                </div>
              </div>
            </el-scrollbar>
          </el-main>
        </el-container>
      </el-container>
    </div>
    <div class="question-footer">
      <span class="question-save-status" data-test="save-status" role="status">{{ saveStatus }}</span>
      <el-button size="large" type="info" :loading="isSaving" :disabled="!codeDoc?.ready" @click="handlePostProblemAnswer()">Save</el-button>
      <el-button size="large" type="info" @click="handleGetProblemAnswer()">Pull</el-button>
      <el-button size="large" type="info" :disabled="!codeDoc?.ready" @click="handleClearFormat()">Clear</el-button>
      <el-button size="large" type="primary" :loading="runState.kind === 'running'" :disabled="!codeDoc?.ready" @click="handlePostProblemAnswerCompile()">Run</el-button>
    </div>

    <el-dialog v-model="codeFormVisible" title="Code History" width="600" align-center>
      <CodeEditor 
        theme="intellij-light" 
        width= "100%" 
        height="400px" 
        :read-only="true" 
        border-radius="0px" 
        :languages="[['bash', 'Result']]"
        v-model="copyCode"
        style="border: 1px solid #dcdfe6"
      />
    </el-dialog>
  </div>
</template>

<script>
axios.defaults.headers.common['Authorization'] = 'Bearer ' + localStorage.getItem('accessToken');

// 모듈 임포트
import hljs from 'highlight.js'
import CodeEditor from 'simple-code-editor'
import axios from 'axios'
import { ElNotification } from 'element-plus'
import RunResult from '@/components/question/RunResult.vue'
import { toRequestError, toRunState } from '@/utils/apiResult'
import { chooseCode, currentMemberId, draftKey, isSaved, readDraft, removeDraft, writeDraft } from '@/utils/codeDraft'

// 채점은 서버에서 10초 안에 끝난다. 답이 없을 때 Run이 계속 꺼져 있지 않게 넉넉히 기다린 뒤 멈춘다.
const RUN_TIMEOUT = 60000
// 입력이 이만큼 멈추면 자동 저장한다.
const AUTO_SAVE_DELAY = 1000
// 한 언어의 요청은 차례로 보낸다. 답이 없는 요청이 다음 저장을 막지 않게 기다리는 시간을 정한다.
const CODE_TIMEOUT = 10000

const CONFLICT_MESSAGE = '서버에 저장된 코드와 다릅니다. 쓸 코드를 먼저 골라 주세요.'

export default {  
  components: {
    CodeEditor,
    RunResult
  },
  data() {
    return {
      environmentVariable: {
        isMounted: false,
      },
      /**
       * URL경로에서 할당된 값
       */
      pathVariable: {
        problemId: this.$route.params.id,
        uuid: ''
      },
      /**
       * 문제 세부정보 응답 객체
       */
      problemDetailResponse: {
        problemId: '',
        title: '',
        description: '',
        restriction: '',
        inputOutputExample: '',
        rank: ''
      },
      /**
       * 문제 포멧 요청 객체
       */
      problemFormatRequest: {
        language: 'PYTHON'
      },
      /**
       * 문제 답변 식별값
       */
      problemAnswerResponse: {
        uuid: ''
      },
      /**
       * 언어별로 쓰던 코드. 응답은 요청을 보낸 언어의 코드에만 반영한다.
       */
      codeDocs: {},
      memberId: currentMemberId(),
      /**
       * 문제 제출 목록 응답 객체
       */
      problemAnswerSubmitResponse: {
        list: []
      },


      
      menuData: {
        activeIndex: '1'
      },
      problemData: {
        problemId: '',
        title: '',
        rank: '',
        restriction: '',
        description: '',
        inputOutputExample: ''
      },
      problemAnswerData: {
        languageType: '',
        standardFormat: '',
        savedFormat: ''
      },
      /**
       * 실행 결과 화면 상태
       */
      runState: { kind: 'idle' },
      isSaving: false,
      problemAnswerHistoryData: [],
      codeFormVisible: false,
      copyCode: ''
    }
  },
  computed: {
    codeDoc() {
      return this.codeDocs[this.problemFormatRequest.language];
    },
    code: {
      get() {
        return this.codeDoc?.code ?? '';
      },
      set(value) {
        const doc = this.codeDoc;
        if (doc?.ready && value !== doc.code) this.changeCode(doc, value);
      }
    },
    saveStatus() {
      const doc = this.codeDoc;
      if (!doc) return this.memberId === null ? '로그인이 필요합니다' : '';
      if (!doc.ready) {
        return doc.loadFailed ? '코드를 불러오지 못했습니다. Pull을 눌러 다시 시도해 주세요.' : '불러오는 중';
      }
      if (doc.saving) return '저장 중';
      if (isSaved(doc) && doc.conflict === null) return '저장됨';
      return doc.kept ? '저장 안 됨 (이 브라우저에 보관 중)' : '저장 안 됨';
    }
  },
  /**
   * 화면 마운트 이벤트
   */
  async mounted() {
    window.addEventListener('auth-changed', this.handleAuthChanged);
    window.addEventListener('storage', this.handleAuthChanged);
    await this.handleGetProblemDetail();
    this.environmentVariable.isMounted = true;
    this.openCode();
  },
  beforeUnmount() {
    window.removeEventListener('auth-changed', this.handleAuthChanged);
    window.removeEventListener('storage', this.handleAuthChanged);
    for (const doc of Object.values(this.codeDocs)) {
      clearTimeout(doc.timer);
      if (doc.ready && !isSaved(doc)) this.saveCode(doc);
    }
  },
  methods: {
    /**
     * 서브 메뉴 선택 이벤트
     */
    handleSelectMenu(selectedIndex) {
      this.menuData.activeIndex = selectedIndex
    },
    /**
     * 문제의 세부 정보 조회
     */
    async handleGetProblemDetail() {
      try {
        const response = await axios.get('/api/problems/detail', {
          headers: {
            'Authorization': 'Bearer ' + localStorage.getItem('accessToken')
          },
          params: {
            problemId: this.pathVariable.problemId
          }
        });

        const data = response.data.data;
        Object.assign(this.problemDetailResponse, {
          problemId: data.problemId,
          title: data.title,
          description: data.description,
          restriction: data.restriction,
          inputOutputExample: data.inputOutputExample,
          rank: data.rank
        });
      } catch (error) {
        console.error("문제 세부 정보를 가져오는 중 오류 발생:", error);
      }
    },
    /**
     * 언어 선택 변경 이벤트
     */
    handleChangeLanguage(language) {
      this.problemFormatRequest.language = language;
      if(this.environmentVariable.isMounted) {
        this.openCode();
      }
    },
    /**
     * 로그인한 회원이 바뀌면 앞사람의 코드와 결과를 화면에서 지운다.
     */
    handleAuthChanged() {
      const memberId = currentMemberId();
      if (memberId === this.memberId) return;

      Object.values(this.codeDocs).forEach((doc) => clearTimeout(doc.timer));
      this.codeDocs = {};
      this.memberId = memberId;
      this.runState = { kind: 'idle' };
      this.problemAnswerSubmitResponse.list = [];
      this.problemAnswerResponse.uuid = '';
      this.handleClose();
      if (memberId !== null && this.environmentVariable.isMounted) this.openCode();
    },
    /**
     * 선택한 언어의 코드 열기. 이미 쓰던 코드가 있으면 그대로 보여 준다.
     */
    openCode() {
      const language = this.problemFormatRequest.language;
      if (!this.codeDocs[language]) {
        this.codeDocs[language] = {
          language,
          memberId: this.memberId,
          key: draftKey(this.memberId, this.pathVariable.problemId, language),
          code: '',
          base: '',
          sent: null,
          conflict: null,   // 고르기를 기다리는 서버 코드
          ready: false,     // 편집할 코드가 있음
          verified: false,  // 서버 코드를 한 번은 확인함
          loadFailed: false,
          saving: false,
          kept: false,
          timer: undefined,
          queue: Promise.resolve()
        };
      }
      if (!this.codeDoc.ready) this.loadCode(this.codeDoc);
    },
    /**
     * 같은 언어의 요청을 차례로 처리. 늦게 온 응답이 최신 코드를 덮지 않는다.
     */
    enqueue(doc, task) {
      const result = doc.queue.then(task);
      doc.queue = result.catch(() => {});
      return result;
    },
    loadCode(doc) {
      return this.enqueue(doc, async () => {
        if (doc.ready) return;
        doc.loadFailed = false;
        const draft = readDraft(doc.key);
        try {
          const serverCode = await this.fetchServerCode(doc);
          Object.assign(doc, draft ?? { code: serverCode, base: serverCode });
          this.applyServerCode(doc, serverCode);
          doc.ready = true;
        } catch (error) {
          console.error("코드를 불러오는 중 오류 발생:", error);
          if (draft) Object.assign(doc, draft, { ready: true, kept: true });
          else doc.loadFailed = true;
        }
      });
    },
    async fetchServerCode(doc) {
      this.checkMember(doc);
      const response = await axios.get('/api/problems/format', {
        headers: {
          'Authorization': 'Bearer ' + localStorage.getItem('accessToken')
        },
        params: {
          problemId: this.problemDetailResponse.problemId,
          language: doc.language
        },
        timeout: CODE_TIMEOUT
      });
      if (response.data.status !== 'SUCCESS') throw this.toResponseError(response);

      if (this.codeDocs[doc.language] === doc) this.problemAnswerResponse.uuid = response.data.data.uuid;
      return response.data.data.code;
    },
    /**
     * 서버 코드를 확인한 뒤 쓸 코드 정하기
     */
    applyServerCode(doc, serverCode) {
      const choice = chooseCode(doc, serverCode);
      doc.verified = true;
      doc.conflict = choice === 'conflict' ? serverCode : null;
      if (choice === 'conflict') {
        this.keepDraft(doc);
        return;
      }
      if (choice === 'server') {
        this.useServerCode(doc, serverCode);
        return;
      }
      doc.base = serverCode;
      doc.sent = null;
      this.keepDraft(doc);
      this.scheduleSave(doc);
    },
    useServerCode(doc, serverCode) {
      const previous = doc.code;
      Object.assign(doc, { code: serverCode, base: serverCode, sent: null, conflict: null, kept: false });
      removeDraft(doc.key, previous);
    },
    changeCode(doc, code) {
      doc.code = code;
      this.keepDraft(doc);
      this.scheduleSave(doc);
    },
    keepDraft(doc) {
      doc.kept = writeDraft(doc.key, doc);
    },
    scheduleSave(doc) {
      clearTimeout(doc.timer);
      doc.timer = setTimeout(() => this.saveCode(doc), AUTO_SAVE_DELAY);
    },
    /**
     * 서버에 저장. 성공하면 null, 실패하면 이유를 돌려준다.
     */
    saveCode(doc, force = false) {
      return this.enqueue(doc, async () => {
        try {
          await this.checkBeforeSend(doc);
          if (!force && isSaved(doc)) {
            this.markSaved(doc, doc.code);
            return null;
          }

          const code = doc.code;
          doc.saving = true;
          this.markSent(doc, code);
          const response = await axios.post('/api/problems/answer', {
            code,
            language: doc.language,
            problemId: this.problemDetailResponse.problemId
          }, {
            headers: {
              'Authorization': 'Bearer ' + localStorage.getItem('accessToken')
            },
            timeout: CODE_TIMEOUT
          });
          if (response.data.status !== 'SUCCESS') throw this.toResponseError(response);

          this.markSaved(doc, code);
          return null;
        } catch (error) {
          return error.userMessage ?? toRequestError(error).message;
        } finally {
          doc.saving = false;
        }
      });
    },
    /**
     * 저장과 실행은 서버 코드를 덮어쓴다. 덮어써도 되는지 먼저 확인한다.
     */
    async checkBeforeSend(doc) {
      this.checkMember(doc);
      if (!doc.verified) this.applyServerCode(doc, await this.fetchServerCode(doc));
      if (doc.conflict !== null) throw this.userError(CONFLICT_MESSAGE);
    },
    checkMember(doc) {
      if (currentMemberId() !== doc.memberId) {
        throw this.userError('로그인한 계정이 바뀌었습니다. 새로고침해 주세요.');
      }
    },
    userError(message) {
      return Object.assign(new Error(message), { userMessage: message });
    },
    toResponseError(response) {
      return this.userError(response.data.message || '서버가 요청을 처리하지 못했습니다.');
    },
    markSent(doc, code) {
      if (code !== doc.base) doc.sent = code;
      if (!isSaved(doc)) this.keepDraft(doc);
    },
    markSaved(doc, code) {
      doc.base = code;
      doc.sent = null;
      if (doc.code === code) {
        doc.kept = false;
        removeDraft(doc.key, code);
      } else {
        this.keepDraft(doc);
      }
    },
    /**
     * 서버 코드와 다를 때 지금 코드를 선택
     */
    handleUseMyCode() {
      const doc = this.codeDoc;
      Object.assign(doc, { base: doc.conflict, sent: null, conflict: null });
      this.keepDraft(doc);
      this.saveCode(doc);
    },
    /**
     * 서버 코드와 다를 때 서버 코드를 선택
     */
    handleUseServerCode() {
      this.useServerCode(this.codeDoc, this.codeDoc.conflict);
    },
    /**
     * 코드 초기화
     */
    async handleClearFormat() {
      const doc = this.codeDoc;
      try {
        await this.$confirm(
          'Your written code will be reset. Continue?',
          'Reset code',
          {
            confirmButtonText: 'OK',
            cancelButtonText: 'Cancel',
            type: 'warning',
          }
        );
      } catch {
        return;
      }

      const before = doc.code;
      try {
        const response = await axios.get('/api/problems/format/clear', {
          headers: {
            'Authorization': 'Bearer ' + localStorage.getItem('accessToken')
          },
          params: {
            problemId: this.problemDetailResponse.problemId,
            language: doc.language
          },
          timeout: CODE_TIMEOUT
        });
        if (response.data.status !== 'SUCCESS') throw this.toResponseError(response);
        if (this.codeDocs[doc.language] !== doc) return;
        if (doc.code !== before) throw this.userError('그사이 코드가 바뀌어 되돌리지 않았습니다.');

        this.changeCode(doc, response.data.data.code);
      } catch (error) {
        ElNotification({ title: '되돌리기 실패', message: error.userMessage ?? toRequestError(error).message, type: 'error' });
      }
    },
    /**
     * 문제 답변 저장(컴파일은 미수행)
     */
    async handlePostProblemAnswer() {
      if (this.isSaving) return;
      this.isSaving = true;
      const failure = await this.saveCode(this.codeDoc, true);
      this.isSaving = false;

      if (failure === null) {
        ElNotification({ title: '저장 완료', message: '코드를 저장했습니다.', type: 'success' });
      } else {
        this.notifySaveFailure(failure);
      }
    },
    notifySaveFailure(message) {
      ElNotification({ title: '저장 실패', message: message || '코드를 저장하지 못했습니다.', type: 'error' });
    },
    /**
     * 저장된 문제 답변 조회. 저장 안 한 코드가 있으면 덮지 않고 고르게 한다.
     */
    handleGetProblemAnswer() {
      const doc = this.codeDoc;
      if (!doc?.ready) {
        this.openCode();
        return;
      }
      return this.enqueue(doc, async () => {
        try {
          const serverCode = await this.fetchServerCode(doc);
          if (doc.code === serverCode || isSaved(doc)) {
            this.useServerCode(doc, serverCode);
          } else {
            doc.conflict = serverCode;
          }
          doc.verified = true;
        } catch (error) {
          ElNotification({ title: '불러오기 실패', message: error.userMessage ?? toRequestError(error).message, type: 'error' });
        }
      });
    },
    /**
     * 문제 컴파일 수행
     */
    async handlePostProblemAnswerCompile() {
      if (this.runState.kind === 'running') return;
      const doc = this.codeDoc;
      if (doc.conflict !== null) {
        ElNotification({ title: '실행하지 않음', message: CONFLICT_MESSAGE, type: 'warning' });
        return;
      }
      this.runState = { kind: 'running' };
      this.showRunResult();

      // 서버는 채점이 끝날 때 실행한 코드를 저장한다. 그사이 고친 코드가 덮이지 않게 저장과 같은 줄에 세운다.
      const runState = await this.enqueue(doc, async () => {
        try {
          await this.checkBeforeSend(doc);
          const code = doc.code;
          this.markSent(doc, code);
          const response = await axios.post('/api/problems/compile', {
            problemId: this.problemDetailResponse.problemId,
            code,
            language: doc.language
          }, {
            headers: {
              'Authorization': 'Bearer ' + localStorage.getItem('accessToken')
            },
            timeout: RUN_TIMEOUT
          });

          const state = toRunState(response.data, doc.language);
          if (state.kind === 'graded') this.markSaved(doc, code);
          return state;
        } catch (error) {
          return error.userMessage ? { kind: 'server-error', message: error.userMessage } : toRequestError(error);
        }
      });

      // 그사이 로그인한 회원이 바뀌었으면 앞사람의 결과를 보여 주지 않는다.
      if (this.codeDocs[doc.language] !== doc) return;
      this.runState = runState;
      this.showRunResult();
    },
    /**
     * 에디터 아래에 있는 결과가 보이게 스크롤
     */
    async showRunResult() {
      await this.$nextTick();
      this.$refs.runResult?.$el.scrollIntoView?.({ block: 'nearest' });
    },
    /**
     * 문제 제출 내역 조회
     */
    async handleProblemAnswerSubmitsRefresh() {
      const memberId = this.memberId;
      try {
        const response = await axios.get('/api/problems/answer/submit', {
          headers: {
            'Authorization': 'Bearer ' + localStorage.getItem('accessToken')
          },
          params: {
            problemId: this.problemDetailResponse.problemId,
            uuid: this.problemAnswerResponse.uuid
          }
        });

        const data = response.data.data;
        if (memberId !== this.memberId) return;
        this.problemAnswerSubmitResponse.list = data;
      } catch (error) {
        console.error("문제 제출 내역을 조회하는 중 오류 발생:", error)
      }
    },
    /**
     * 제출 일자 포멧을 변경하는 함수
     */
    formatDate(row) {
      const input = row.submitDate;
      const date = new Date(input);

      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');

      const hours = String(date.getHours()).padStart(2, '0');
      const minutes = String(date.getMinutes()).padStart(2, '0');

      return `${year}-${month}-${day} ${hours}:${minutes}`;
    },
    /**
     * 언어 포멧을 변경하는 함수
     */
    formatLanguage(row) {
      const input = row.language;
      return input.charAt(0).toUpperCase() + input.slice(1).toLowerCase();
    },



    handleShowCode(row) {
      this.copyCode = row.code
      this.codeFormVisible = true
    },
    handleClose() {
      this.copyCode = ''
      this.codeFormVisible = false
    }
  }
}
</script>

<style>
/* question */
.question-body {
  height: 535px;
}
.question-body-aside {
  height: 535px;
  border-right: 1px solid #dcdfe6;
  font-size: 17px;
}
.question-body-main {
  height: 535px;
  --el-main-padding: 0px;
}
.question-footer {
  background-color: #fff;
  border-top: 1px solid #dcdfe6;
  text-align: right;
  padding: 10px;
}
.question-save-status {
  float: left;
  padding: 8px 10px;
  color: #606266;
  font-size: 14px;
}
.question-code-conflict p {
  margin: 0 0 8px;
}
.question-footer > .el-button {
  margin-left: 7px;
  width: 80px;
  font-size: medium
}
.question-editor-answer {
  border-top: 1px solid #dcdfe6;
}
.question-body-problem-description {
  padding: 20px 10px;
  border-bottom: 1px solid #dcdfe6;
}
.question-body-problem-description-title {
  font-weight: bold;
  margin-bottom: 15px;
}
.question-body-restrictions {
  padding: 20px 10px;
  border-bottom: 1px solid #dcdfe6;
}
.question-body-restrictions-title {
  font-weight: bold;
  margin-bottom: 15px;
}
.question-body-input-output-example {
  padding: 20px 10px;
}
.question-body-input-output-example-title {
  font-weight: bold;
  margin-bottom: 15px;
}
.question-body-problem-submit {
  padding: 20px 10px;
  border-bottom: 1px solid #dcdfe6;
}
.question-body-problem-submit-refresh {
  display: flex; 
  justify-content: right; 
  align-items: center; 
  margin-bottom: 10px;
}
.question-body-problem-submit-refresh-icon {
  cursor: pointer;
}
</style>