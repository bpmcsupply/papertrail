import { cn } from "@/lib/utils";
export const Card = ({ className, ...p }: React.ComponentProps<"div">) => <div className={cn("rounded-lg border bg-background shadow-sm", className)} {...p} />;
export const CardHeader = ({ className, ...p }: React.ComponentProps<"div">) => <div className={cn("flex flex-col gap-1 p-5", className)} {...p} />;
export const CardTitle = ({ className, ...p }: React.ComponentProps<"h3">) => <h3 className={cn("font-semibold leading-none", className)} {...p} />;
export const CardContent = ({ className, ...p }: React.ComponentProps<"div">) => <div className={cn("p-5 pt-0", className)} {...p} />;
