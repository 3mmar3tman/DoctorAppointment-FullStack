import { forwardRef } from "react";
import { Link } from "react-router-dom";
import { LoaderCircle } from "lucide-react";

const variants = {
  primary:
    "bg-navy-800 text-white shadow-sm hover:bg-navy-700 hover:shadow-md active:bg-navy-900",
  secondary:
    "bg-teal-700 text-white shadow-sm hover:bg-teal-800 active:bg-teal-800",
  outline:
    "border border-navy-200 bg-white text-navy-800 hover:border-teal-500 hover:bg-teal-50",
  ghost: "text-navy-700 hover:bg-navy-50 hover:text-navy-900",
  soft: "bg-teal-50 text-teal-700 hover:bg-teal-100",
  danger: "bg-red-600 text-white hover:bg-red-700",
  white: "bg-white text-navy-800 shadow-sm hover:bg-navy-50",
};

const sizes = {
  sm: "min-h-9 px-3.5 py-2 text-xs",
  md: "min-h-11 px-5 py-2.5 text-sm",
  lg: "min-h-12 px-6 py-3 text-sm",
};

const Button = forwardRef(function Button(
  {
    children,
    className = "",
    variant = "primary",
    size = "md",
    to,
    href,
    loading = false,
    disabled,
    type = "button",
    ...props
  },
  ref
) {
  const classes = `inline-flex items-center justify-center gap-2 rounded-xl font-bold transition duration-200 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 ${variants[variant]} ${sizes[size]} ${className}`;
  const content = (
    <>
      {loading && <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />}
      {children}
    </>
  );

  if (to) {
    return (
      <Link ref={ref} to={to} className={classes} {...props}>
        {content}
      </Link>
    );
  }

  if (href) {
    return (
      <a ref={ref} href={href} className={classes} {...props}>
        {content}
      </a>
    );
  }

  return (
    <button
      ref={ref}
      type={type}
      className={classes}
      disabled={disabled || loading}
      {...props}
    >
      {content}
    </button>
  );
});

export default Button;
