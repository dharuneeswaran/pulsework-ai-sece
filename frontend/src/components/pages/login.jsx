import { Link } from "react-router";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useLocation, useNavigate } from "react-router-dom";
import { z } from "zod";
import api from "../../api";

const loginSchema = z.object({
  email: z.string().trim().min(1, "Email is required.").email("Enter a valid email address."),
  password: z
    .string()
    .min(1, "Password is required.")
    .refine((password) => password.trim().length > 0, "Password cannot contain only spaces."),
});

const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = ({ email, password }) =>
    api
      .post("/auth/login", { email, password })
      .then(({ data }) => {
        if (!data.token) {
          setError("root", {
            type: "server",
            message: "The login response did not include an authentication token.",
          });
          return;
        }

        localStorage.setItem("token", data.token);
        navigate("/tasks", { replace: true });
      })
      .catch((requestError) => {
        setError("root", {
          type: "server",
          message:
            requestError.response?.data?.message ??
            "Unable to log in. Check that the API server is running.",
        });
      });

  return (
    <main className="grid min-h-dvh place-items-center bg-[#fffaf0] px-4 py-6 font-sans text-[#29231d]">
      <section
        className="w-full max-w-[424px] rounded-[14px] border-2 border-[#e5d4ad] bg-white px-8 pt-9 pb-[18px] shadow-[0_12px_40px_rgba(89,55,18,0.08)] max-[420px]:px-[22px]"
        aria-labelledby="login-title"
      >
        <h1 className="mb-8 text-center text-[23px] leading-[1.3] font-bold text-[#812329]" id="login-title">
          PulseWorks AI
        </h1>
        <form className="flex flex-col gap-[26px]" onSubmit={handleSubmit(onSubmit)} noValidate>
          <label className="flex flex-col gap-1 text-sm" htmlFor="login-email">
            <span>Email</span>
            <input
              id="login-email"
              type="email"
              placeholder="name@college.edu"
              autoComplete="email"
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? "login-email-error" : undefined}
              className="h-11 w-full rounded-md border-2 border-[#dfd2ba] bg-white px-3 text-sm text-[#29231d] placeholder:text-[#8c8170] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c99a3b] aria-invalid:border-[#b42318]"
              {...register("email")}
            />
            {errors.email && (
              <span className="text-[13px] leading-[1.4] text-[#b42318]" id="login-email-error" role="alert">
                {errors.email.message}
              </span>
            )}
          </label>
          <label className="flex flex-col gap-1 text-sm" htmlFor="login-password">
            <span>Password</span>
            <input
              id="login-password"
              type="password"
              placeholder="**********"
              autoComplete="current-password"
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? "login-password-error" : undefined}
              className="h-11 w-full rounded-md border-2 border-[#dfd2ba] bg-white px-3 text-sm text-[#29231d] placeholder:text-[#8c8170] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c99a3b] aria-invalid:border-[#b42318]"
              {...register("password")}
            />
            {errors.password && (
              <span className="text-[13px] leading-[1.4] text-[#b42318]" id="login-password-error" role="alert">
                {errors.password.message}
              </span>
            )}
          </label>
          {location.state?.registered && (
            <p className="-mb-3 text-sm text-emerald-700" role="status">
              Account created. Log in with your new credentials.
            </p>
          )}
          <button
            className="-mt-px min-h-[52px] rounded-lg bg-[#8f252b] text-[15px] font-bold text-white transition-colors duration-150 hover:bg-[#701b20] active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#c99a3b] disabled:cursor-not-allowed disabled:opacity-65 motion-reduce:transition-none"
            type="submit"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Logging in..." : "Log in"}
          </button>
          {errors.root && (
            <p className="-mt-3 text-[13px] leading-[1.4] text-[#b42318]" role="alert">
              {errors.root.message}
            </p>
          )}
        </form>
        <p className="mt-[31px] mb-0 text-center text-sm leading-6 text-[#695c48]">
          New here? <Link className="ml-1 font-semibold text-[#8f252b] no-underline hover:underline focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#c99a3b]" to="/register">Create a workspace</Link>
        </p>
      </section>
    </main>
  );
};

export default Login;