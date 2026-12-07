import Image from 'next/image';

type Props = {
  src?: string;
  alt: string;
  className?: string;
  /** 잘릴 때 위쪽부터 보이게 (세로 포스터의 제목·얼굴이 잘리지 않게) */
  alignTop?: boolean;
};

// 크기·모양은 className 으로 정한다. src 가 없으면 회색 플레이스홀더.
export default function Thumb({ src, alt, className = '', alignTop = false }: Props) {
  return (
    <div className={`relative shrink-0 overflow-hidden bg-neutral-200 ${className}`}>
      {src && <Image src={src} alt={alt} fill sizes="480px" className={alignTop ? 'object-cover object-top' : 'object-cover'} />}
    </div>
  );
}
