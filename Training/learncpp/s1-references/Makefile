SRC = \
	  references.hpp \
	  references.cpp

RM = rm -rf

all: compile run

compile:
	c++ -std=c++23 -Wall -Wextra -Werror -DSCRATCH_MAIN ${SRC}

run:
	./a.out

clean:
	$(RM) *.ghc

fclean: clean
	$(RM) a.out
