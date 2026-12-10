import { useEffect, useState } from "react";
import api from "../api";
import { Link, useParams } from "react-router";
import TaskAttachments from "./attachments/TaskAttachments";

const API_URL = "/tasks";

const statusClass = {
  "To do": "bg-[#9a6d19]",
  "In progress": "bg-[#8f252b]",
  Done: "bg-[#2f865c]",
};

const TaskDetails = () => {
  const { taskId } = useParams();
  const [request, setRequest] = useState({
    taskId: null,
    task: null,
    error: "",
  });
  const [analysis, setAnalysis] = useState({
    taskId: null,
    loading: false,
    result: "",
    error: "",
  });
  const [promptState, setPromptState] = useState({ taskId: null, value: "" });
  const [analysisPanel, setAnalysisPanel] = useState({
    taskId: null,
    open: false,
  });

  useEffect(() => {
    let isCurrentRequest = true;

    api
      .get(`${API_URL}/${taskId}`)
      .then(({ data }) => {
        if (isCurrentRequest) {
          setRequest({ taskId, task: data, error: "" });
        }
      })
      .catch((requestError) => {
        if (isCurrentRequest) {
          setRequest({
            taskId,
            task: null,
            error:
              requestError.response?.data?.message ??
              "Unable to load task details.",
          });
        }
      });

    return () => {
      isCurrentRequest = false;
    };
  }, [taskId]);

  const isCurrentTask = request.taskId === taskId;
  const task = isCurrentTask ? request.task : null;
  const error = isCurrentTask ? request.error : "";
  const loading = !isCurrentTask;
  const taskAnalysis = analysis.taskId === taskId
    ? analysis
    : { loading: false, result: "", error: "" };
  const analysisPrompt = promptState.taskId === taskId ? promptState.value : "";
  const isAnalysisPanelOpen =
    analysisPanel.taskId === taskId && analysisPanel.open;

  const handleAnalyzeTask = async (event) => {
    event.preventDefault();
    const prompt = analysisPrompt.trim();

    setAnalysis({ taskId, loading: true, result: "", error: "" });
    try {
      const { data } = await api.post(`/ai/analyse/${taskId}`, { prompt });
      setAnalysis({
        taskId,
        loading: false,
        result: data.result ?? "Analysis completed.",
        error: "",
      });
    } catch (requestError) {
      setAnalysis({
        taskId,
        loading: false,
        result: "",
        error:
          requestError.response?.data?.message ??
          "Unable to analyze this task. Please try again.",
      });
    }
  };

  return (
    <main className="mx-auto max-w-4xl px-8 py-8 max-sm:px-4">
      <Link
        to="/tasks"
        className="mb-6 inline-flex rounded-md text-sm font-medium text-[#8f252b] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c99a3b]"
      >
        Back to tasks
      </Link>

      {loading ? (
        <p className="mt-5 text-sm text-zinc-600">Loading task...</p>
      ) : error ? (
        <p className="mt-5 rounded-lg bg-red-50 p-4 text-sm text-red-700" role="alert">
          {error}
        </p>
      ) : task ? (
        <article className="mt-5 rounded-[10px] border-2 border-[#e5d4ad] bg-white p-6 sm:p-8">
          <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
            <h1 className="text-2xl font-semibold text-[#812329]">
              {task.title}
            </h1>
            <span
              className={`rounded-xl px-4 py-1.5 text-xs font-semibold text-white ${
                statusClass[task.status] ?? "bg-[#5d6970]"
              }`}
            >
              {task.status}
            </span>
          </div>

          <dl className="grid gap-6 border-t border-[#eadfc7] pt-5">
            <div>
              <dt className="mb-2 text-sm font-semibold text-[#812329]">
                Description
              </dt>
              <dd className="whitespace-pre-wrap text-sm leading-6 text-[#51463a]">
                {task.description || "No description provided."}
              </dd>
            </div>
            <div>
              <dt className="mb-2 text-sm font-semibold text-[#812329]">
                Owner
              </dt>
              <dd className="text-sm text-[#51463a]">
                {task.owner || "Unassigned"}
              </dd>
            </div>
            <div>
              <dt className="mb-2 text-sm font-semibold text-[#812329]">
                Attachments
              </dt>
              <p className="text-sm text-[#51463a]">
                Add and view task images in the attachments folder below.
              </p>
            </div>
          </dl>
          <section className="mt-6 border-t border-[#eadfc7] pt-5">
            <button
              type="button"
              aria-expanded={isAnalysisPanelOpen}
              aria-controls="task-analysis-panel"
              onClick={() =>
                setAnalysisPanel({
                  taskId,
                  open: !isAnalysisPanelOpen,
                })
              }
              className="rounded-lg bg-[#8f252b] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#701b20] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c99a3b]"
            >
              AI Analysis
            </button>
            {isAnalysisPanelOpen && (
              <div id="task-analysis-panel" className="mt-4">
                <h2 className="font-semibold text-[#812329]">
                  AI task analysis
                </h2>
                <p className="mt-1 mb-4 text-sm text-[#51463a]">
                  Enter a prompt, or leave it blank to analyze the task description.
                </p>
                <form onSubmit={handleAnalyzeTask}>
                  <label htmlFor="task-analysis-prompt" className="mb-2 block text-sm font-medium text-[#51463a]">
                    Your prompt
                  </label>
                  <textarea
                    id="task-analysis-prompt"
                    value={analysisPrompt}
                    onChange={(event) =>
                      setPromptState({ taskId, value: event.target.value })
                    }
                    placeholder="For example: Identify risks and suggest the next three steps."
                    rows={3}
                    maxLength={2000}
                    disabled={taskAnalysis.loading}
                    className="mb-3 w-full resize-y rounded-lg border border-[#dfd2ba] bg-white px-4 py-3 text-sm focus:border-[#a93438] focus:outline-none focus:ring-2 focus:ring-[#f0dfb8] disabled:bg-slate-50"
                  />
                  <button
                    type="submit"
                    disabled={taskAnalysis.loading}
                    className="rounded-lg border border-[#8f252b] px-4 py-2.5 text-sm font-semibold text-[#8f252b] transition hover:bg-[#fff8e9] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c99a3b] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {taskAnalysis.loading ? "Generating..." : "Generate analysis"}
                  </button>
                </form>
                {taskAnalysis.error && (
                  <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">
                    {taskAnalysis.error}
                  </p>
                )}
                {taskAnalysis.result && (
                  <div className="mt-4 rounded-lg bg-[#fff8e9] p-4" aria-live="polite">
                    <h3 className="mb-2 text-sm font-semibold text-[#812329]">
                      Analysis result
                    </h3>
                    <p className="whitespace-pre-wrap text-sm leading-6 text-[#51463a]">
                      {taskAnalysis.result}
                    </p>
                  </div>
                )}
              </div>
            )}
          </section>
          <TaskAttachments
            task={task}
            onTaskUpdated={(updatedTask) =>
              setRequest({ taskId, task: updatedTask, error: "" })
            }
          />
        </article>
      ) : (
        <p className="mt-5 text-sm text-zinc-600">Task not found.</p>
      )}
    </main>
  );
};

export default TaskDetails;