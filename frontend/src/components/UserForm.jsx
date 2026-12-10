import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

const userSchema = z.object({
  username: z.string().trim().min(1, "Enter a username."),
  email: z.string().trim().email("Enter a valid email address."),
  phonenumber: z
    .string()
    .trim()
    .regex(/^[0-9]{7,15}$/, "Enter a phone number with 7 to 15 digits."),
});

const UserForm = ({ user, onSubmit, onCancel }) => {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(userSchema),
    defaultValues: {
      username: user?.username ?? "",
      email: user?.email ?? "",
      phonenumber: user?.phonenumber ?? "",
    },
  });

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="mb-8 rounded-xl border border-[#eadfc7] bg-white p-5 shadow-sm"
    >
      <h2 className="mb-4 text-lg font-semibold text-zinc-900">
        {user ? "Edit user" : "Add a user"}
      </h2>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium text-zinc-700">
          Username
          <input
            {...register("username")}
            aria-invalid={Boolean(errors.username)}
            className="mt-1 w-full rounded-lg border border-[#dfd2ba] px-3 py-2 text-zinc-900 focus:outline-none focus:ring-2 focus:ring-[#d9ae52]"
          />
          {errors.username && (
            <span role="alert" className="mt-1 block text-sm text-red-700">
              {errors.username.message}
            </span>
          )}
        </label>

        <label className="block text-sm font-medium text-zinc-700">
          Email
          <input
            type="email"
            {...register("email")}
            aria-invalid={Boolean(errors.email)}
            className="mt-1 w-full rounded-lg border border-[#dfd2ba] px-3 py-2 text-zinc-900 focus:outline-none focus:ring-2 focus:ring-[#d9ae52]"
          />
          {errors.email && (
            <span role="alert" className="mt-1 block text-sm text-red-700">
              {errors.email.message}
            </span>
          )}
        </label>

        <label className="block text-sm font-medium text-zinc-700 sm:col-span-2">
          Phone number
          <input
            type="tel"
            {...register("phonenumber")}
            aria-invalid={Boolean(errors.phonenumber)}
            className="mt-1 w-full rounded-lg border border-[#dfd2ba] px-3 py-2 text-zinc-900 focus:outline-none focus:ring-2 focus:ring-[#d9ae52]"
          />
          {errors.phonenumber && (
            <span role="alert" className="mt-1 block text-sm text-red-700">
              {errors.phonenumber.message}
            </span>
          )}
        </label>
      </div>

      <div className="mt-4 flex gap-2">
        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded-lg bg-[#8f252b] px-4 py-2 text-sm font-medium text-white hover:bg-[#701b20] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c99a3b] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSubmitting ? "Saving..." : user ? "Save changes" : "Add user"}
        </button>

        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border border-[#dfd2ba] px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-[#fff8e9]"
        >
          Cancel
        </button>
      </div>
    </form>
  );
};

export default UserForm;