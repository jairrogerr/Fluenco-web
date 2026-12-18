import { useNavigate } from "react-router-dom";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  streakAnterior: number;
}

const StreakResetModal = ({ open, onOpenChange, streakAnterior }: Props) => {
  const navigate = useNavigate();
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm rounded-3xl">
        <DialogHeader>
          <div className="mx-auto mb-2 flex h-16 w-16 items-center justify-center rounded-2xl bg-accent-soft text-4xl grayscale-[40%]" aria-hidden="true">
            🔥
          </div>
          <DialogTitle className="text-center text-xl font-extrabold">Seu streak foi zerado</DialogTitle>
          <DialogDescription className="text-center pt-2">
            Você não completou nenhuma lição ontem e seu streak de{" "}
            <span className="font-bold text-foreground">{streakAnterior} dias</span> foi perdido.
            Que tal recomeçar hoje?
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="flex-col sm:flex-col gap-2 mt-4">
          <button
            onClick={() => {
              onOpenChange(false);
              navigate("/aluno/licoes");
            }}
            className="btn btn-primary w-full"
          >
            Começar agora
          </button>
          <button
            onClick={() => onOpenChange(false)}
            className="btn btn-ghost w-full"
          >
            Fechar
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default StreakResetModal;
